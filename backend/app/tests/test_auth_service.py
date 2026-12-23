import asyncio
import unittest

from app.auth.service import USERS, password_login, request_otp, verify_otp


class AuthServiceTests(unittest.TestCase):
    def test_admin_password_login_requires_second_factor(self):
        result = asyncio.run(password_login('superadmin@ksheeralink.local', 'Admin@12345', require_otp=True))
        self.assertTrue(result['requires_otp'])

    def test_otp_issues_session(self):
        asyncio.run(request_otp('KL-FAR-0426', 'farmer_login'))
        result = asyncio.run(verify_otp('KL-FAR-0426', '123456', 'farmer_login'))
        self.assertIn('access_token', result)
        self.assertIn('refresh_token', result)

    def test_unknown_user_is_rejected(self):
        with self.assertRaises(ValueError):
            asyncio.run(password_login('nobody@example.com', 'BadPass123'))


if __name__ == '__main__':
    unittest.main()
