from pydantic import BaseModel, EmailStr, Field, field_validator


class LoginRequest(BaseModel):
    identifier: str = Field(min_length=3, max_length=160)
    password: str = Field(min_length=8, max_length=128)
    role: str | None = Field(default=None, min_length=2, max_length=40)


class AdminDemoLoginRequest(BaseModel):
    role: str = Field(min_length=2, max_length=40)


class RefreshRequest(BaseModel):
    refresh_token: str | None = Field(default=None, min_length=20)


class LogoutRequest(BaseModel):
    refresh_token: str | None = Field(default=None, min_length=20)
    all_sessions: bool = False


class OTPRequest(BaseModel):
    destination: str = Field(min_length=7, max_length=160)
    purpose: str = Field(min_length=2, max_length=40)


class OTPVerifyRequest(BaseModel):
    destination: str = Field(min_length=7, max_length=160)
    code: str = Field(pattern=r"^\d{6}$")
    purpose: str | None = Field(default=None, max_length=40)
    role: str | None = Field(default=None, min_length=2, max_length=40)


class FarmerRegisterRequest(BaseModel):
    farmer_id: str | None = Field(default=None, min_length=3, max_length=40)
    mobile_number: str = Field(min_length=7, max_length=32)
    full_name: str = Field(min_length=2, max_length=160)
    password: str | None = Field(default=None, min_length=8, max_length=128)

    @field_validator("full_name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        normalized = " ".join(value.split())
        if len(normalized) < 2:
            raise ValueError("Enter your full name")
        return normalized


class FarmerRegisterOtpRequest(BaseModel):
    mobile_number: str = Field(min_length=7, max_length=32)
    full_name: str = Field(min_length=2, max_length=160)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("full_name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        normalized = " ".join(value.split())
        if len(normalized) < 2:
            raise ValueError("Enter your full name")
        return normalized


class FarmerRegisterVerifyRequest(BaseModel):
    mobile_number: str = Field(min_length=7, max_length=32)
    code: str = Field(pattern=r"^\d{6}$")

    @field_validator("mobile_number")
    @classmethod
    def clean_mobile(cls, value: str) -> str:
        return value.strip()


class UserSummary(BaseModel):
    id: str
    identifier: str
    full_name: str
    role: str
    status: str
