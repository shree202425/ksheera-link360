DEMO_FARMER_USER_ID = "7f6d6be8-a9d2-4ad2-a422-61a19b7a0426"
DEMO_FARMER_IDENTIFIER = "KL-FAR-0419"
DEMO_FARMER_NAME = "Venkatesh"
DEMO_FARMER_MOBILE = "+91-00000-00419"
DEMO_FARMER_EMAIL = "venkatesh.demo@example.com"
DEMO_REFERENCE_DATE = "2026-12-25"
# The demo record window closes after the morning shift on the reference date.
DEMO_REFERENCE_LAST_SESSION = "morning"

# Development/preview-only administrator demo accounts. Password sign-in for these
# identifiers is refused whenever demo authentication is disabled (production).
DEMO_ADMIN_IDENTIFIERS = (
    "superadmin@ksheeralink.local",
    "district.admin@ksheeralink.local",
    "society.admin@ksheeralink.local",
    "vet.doctor@ksheeralink.local",
    "insurance.officer@ksheeralink.local",
)


def demo_milk_rate(fat_percent, snf_percent, collected_on):
    from decimal import Decimal, ROUND_HALF_UP

    fat = Decimal(str(fat_percent))
    snf = Decimal(str(snf_percent))
    if collected_on.year == 2026 and collected_on.month >= 11:
        rate = Decimal("52.20") + (fat - Decimal("3.20")) * Decimal("0.55") + (snf - Decimal("8.20")) * Decimal("0.60")
    else:
        monthly_base = Decimal("27.50") + Decimal(max(0, collected_on.month - 1)) * Decimal("0.12")
        rate = monthly_base + (fat - Decimal("3.50")) * Decimal("0.35") + (snf - Decimal("8.20")) * Decimal("0.15")
    return rate.quantize(Decimal("0.0001"), rounding=ROUND_HALF_UP)
