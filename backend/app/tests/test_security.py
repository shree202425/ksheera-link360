from datetime import timedelta
from jose import JWTError
from app.core.security import hash_password, verify_password, create_access_token, decode_token

def test_password_hashing():
    hashed = hash_password('correct horse battery staple')
    assert hashed != 'correct horse battery staple'
    assert verify_password('correct horse battery staple', hashed)
    assert not verify_password('wrong password', hashed)

def test_jwt_round_trip():
    token = create_access_token('user-1')
    assert decode_token(token)['sub'] == 'user-1'

def test_invalid_token():
    try:
        decode_token('not-a-token')
        assert False
    except JWTError:
        assert True
