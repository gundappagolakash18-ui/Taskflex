from app.models import Task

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

