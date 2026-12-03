from django.contrib.auth.models import Group, Permission
from django.db.models import Exists, OuterRef

from .models import User

ADMINISTRATOR_GROUP = "medlink_administrator"
SUPPORT_GROUP = "medlink_support"


def can_administer(user: User) -> bool:
    return user.is_active and user.groups.filter(name=ADMINISTRATOR_GROUP).exists()


def with_staff_roles():
    groups = Group.objects.filter(user=OuterRef("pk"))

    return User.objects.annotate(
        in_administration=Exists(groups.filter(name=ADMINISTRATOR_GROUP)),
        in_support=Exists(groups.filter(name=SUPPORT_GROUP)),
    )


def with_technical_privileges(accounts):
    return accounts.annotate(
        has_technical_group=Exists(
            Group.objects.filter(user=OuterRef("pk"), permissions__isnull=False)
        ),
        has_direct_permission=Exists(Permission.objects.filter(user=OuterRef("pk"))),
    )


def is_technically_privileged(account: User) -> bool:
    return (
        account.is_staff
        or account.is_superuser
        or account.has_technical_group
        or account.has_direct_permission
    )
