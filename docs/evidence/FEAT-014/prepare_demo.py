import uuid
from django.contrib.auth import get_user_model
from apps.profiles.services import save_step, offer_profile, change_journey
User = get_user_model()
for tag in ['vista', 'segunda', 'nueva']:
    email = f'feat014-{tag}-20261111@example.test'
    if User.objects.filter(email=email).exists():
        print(f'{tag}: cuenta ficticia ya preparada; se conserva')
        continue
    user = User.objects.create_user(email, 'clave ficticia perfil 014')
    if tag == 'vista':
        offer_profile(user, uuid.uuid4())
        steps = [
            ('birth', {'birth_date': '2000-02-29'}),
            ('allergies', {'state': 'provided', 'entries': [{'text': 'Alergia ficticia de demostración'}, {'text': 'Entrada ficticia con texto largo ' + 'desarrollo ' * 12}, {'text': 'Ficticio' * 24}, {'text': 'Cuarta entrada ficticia visible completa'}]}),
            ('conditions', {'state': 'none', 'entries': []}),
            ('treatments', {'medications': {'state': 'none', 'entries': []}, 'therapies': {'state': 'provided', 'entries': [{'text': 'Terapia ficticia de prueba'}]}}),
            ('blood', {'state': 'unknown', 'value': ''}),
            ('name', {'display_name': 'Perfil de prueba FEAT-014'}),
        ]
        result = None
        for step, data in steps:
            result = save_step(user, step, 0, uuid.uuid4(), data)
        change_journey(user, result['journey']['version'], uuid.uuid4(), 'omit')
    elif tag == 'segunda':
        offer_profile(user, uuid.uuid4())
        change_journey(user, 0, uuid.uuid4(), 'complete')
    print(f'{tag}: cuenta ficticia preparada')
