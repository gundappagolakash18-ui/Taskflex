from app.models import Payment, Task, TaskAssignment

from tests.conftest import auth_headers, make_user


def _task(db, customer, *, status="SEARCHING_WORKER", payment_status="AUTHORIZED", assigned_worker_id=None):
    task = Task(
        customer_id=customer.id,
        title="Pick up a sealed document",
        description="Collect the sealed document from the office counter.",
        task_type="document_collection",
        status=status,
        urgency="normal",
        area_name="Hanji Nagar",
        city="Belagavi",
        address_text="Private street address",
        latitude=15.8497,
        longitude=74.4977,
        budget=350,
        payment_status=payment_status,
        assigned_worker_id=assigned_worker_id,
        is_scheduled=False,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


def test_verified_workers_see_only_released_unassigned_errands(client, db):
    customer = make_user(db, "CUSTOMER")
    worker = make_user(db, "WORKER")
    assigned_worker = make_user(db, "WORKER")
    visible = _task(db, customer)
    _task(db, customer, payment_status="PENDING")
    _task(db, customer, status="PENDING_CONFIRMATION")
    _task(db, customer, assigned_worker_id=assigned_worker.id)

    response = client.get("/api/v1/workers/open-errands", headers=auth_headers(worker))

    assert response.status_code == 200
    data = response.json()["data"]
    assert data["total"] == 1
    assert data["items"][0]["id"] == visible.id
    assert "address_text" not in data["items"][0]
    assert "latitude" not in data["items"][0]


def test_unverified_workers_cannot_browse_open_errands(client, db):
    worker = make_user(db, "WORKER", is_verified=False)

    response = client.get("/api/v1/workers/open-errands", headers=auth_headers(worker))

    assert response.status_code == 409


def test_verified_worker_can_claim_errand_and_open_tracking(client, db, monkeypatch):
    customer = make_user(db, "CUSTOMER")
    worker = make_user(db, "WORKER")
    task = _task(db, customer)
    db.add(
        Payment(
            task_id=task.id,
            customer_id=customer.id,
            provider="mock",
            amount=350,
            purpose="TASK",
            status="AUTHORIZED",
        )
    )
    db.commit()

    response = client.post(
        f"/api/v1/tasks/{task.id}/claim-open",
        headers=auth_headers(worker),
    )

    assert response.status_code == 200
    db.expire_all()
    assigned = db.query(Task).filter(Task.id == task.id).one()
    assert assigned.assigned_worker_id == worker.id
    assert assigned.status == "ACCEPTED"
    assert db.query(TaskAssignment).filter(TaskAssignment.task_id == task.id).count() == 1

    async def tracking_for_assigned_worker(session, current_task):
        assert current_task.assigned_worker_id == worker.id
        return {
            "task_id": current_task.id,
            "status": current_task.status,
            "tracking_active": True,
            "worker": {"id": worker.id, "full_name": worker.full_name, "avatar_url": None},
        }

    monkeypatch.setattr("app.api.routes.tasks.tracking_snapshot", tracking_for_assigned_worker)
    tracking = client.get(
        f"/api/v1/tasks/{task.id}/tracking",
        headers=auth_headers(worker),
    )
    assert tracking.status_code == 200
    assert tracking.json()["data"]["tracking"]["worker"]["id"] == worker.id

    customer_tracking = client.get(
        f"/api/v1/tasks/{task.id}/tracking",
        headers=auth_headers(customer),
    )
    assert customer_tracking.status_code == 200
    assert customer_tracking.json()["data"]["tracking"]["worker"]["id"] == worker.id

    second_worker = make_user(db, "WORKER")
    duplicate_claim = client.post(
        f"/api/v1/tasks/{task.id}/claim-open",
        headers=auth_headers(second_worker),
    )
    assert duplicate_claim.status_code == 409
    db.expire_all()
    assert db.query(TaskAssignment).filter(TaskAssignment.task_id == task.id).count() == 1


def test_worker_cannot_claim_unpaid_errand(client, db):
    customer = make_user(db, "CUSTOMER")
    worker = make_user(db, "WORKER")
    task = _task(db, customer, payment_status="PENDING")

    response = client.post(
        f"/api/v1/tasks/{task.id}/claim-open",
        headers=auth_headers(worker),
    )

    assert response.status_code == 409
    db.refresh(task)
    assert task.assigned_worker_id is None

