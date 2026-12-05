"""Firebase Authentication ID token verification for the API."""

from datetime import datetime, timezone

from google.auth.exceptions import TransportError
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token
import jwt

from app.core.config import settings
from app.core.exceptions import AppException, ErrorCode, UnauthorizedException
from app.core.logging import get_logger

logger = get_logger("auth")


def verify_firebase_id_token(token: str) -> dict:
    """Verify Firebase's ID token signature and project-bound OIDC claims."""
    if not settings.firebase_auth_enabled:
        raise AppException(
            "Firebase Authentication is not configured on this server.",
            code=ErrorCode.VALIDATION_ERROR,
            status_code=503,
        )

    try:
        # Firebase signs ID tokens with Google's public certificates. No
        # service-account key is needed to verify signature, audience, or expiry.
        certificate_request = google_requests.Request()
        claims = google_id_token.verify_firebase_token(
            token,
            lambda url, method="GET", **kwargs: certificate_request(
                url, method=method, timeout=10, **kwargs
            ),
            audience=settings.firebase_project_id,
        )
    except (ValueError, jwt.PyJWTError) as exc:
        logger.info("firebase_token_rejected")
        raise UnauthorizedException("Firebase sign-in could not be verified. Please try again.") from exc
    except TransportError as exc:
        logger.warning("firebase_certificate_fetch_failed")
        raise AppException(
            "Firebase Authentication is temporarily unavailable.",
            code=ErrorCode.INTERNAL_ERROR,
            status_code=503,
        ) from exc

    if claims.get("iss") != f"https://securetoken.google.com/{settings.firebase_project_id}":
        raise UnauthorizedException("Firebase sign-in could not be verified. Please try again.")
    if not isinstance(claims.get("sub"), str) or not claims["sub"].strip():
        raise UnauthorizedException("Firebase sign-in did not return a valid user identity.")
    auth_time = claims.get("auth_time")
    if not isinstance(auth_time, (int, float)) or auth_time > datetime.now(timezone.utc).timestamp() + 60:
        raise UnauthorizedException("Firebase sign-in could not be verified. Please try again.")
    if not claims.get("email_verified"):
        raise UnauthorizedException("Verify your email address before signing in.")
    if not isinstance(claims.get("email"), str) or not claims["email"].strip():
        raise UnauthorizedException("Firebase sign-in did not return an email address.")
    return claims
