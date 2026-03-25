
import requests
import random
import string
import json

MY = "http://localhost:3000"
REF = "https://REFERENCE-SERVER"

ENDPOINT = "/users"
METHOD = "POST"


# -------- random generators --------

def rand_string():
    length = random.randint(0, 200)
    chars = string.ascii_letters + string.digits + "🔥 \n\t<>"
    return "".join(random.choice(chars) for _ in range(length))

def rand_value():
    choices = [
        None,
        random.randint(-1000, 1000),
        random.random(),
        rand_string(),
        True,
        False,
        [],
        {}
    ]
    return random.choice(choices)

def random_payload():
    payload = {}

    # randomly include fields
    if random.random() < 0.8:
        payload["name"] = rand_value()

    # random extra fields
    for _ in range(random.randint(0,3)):
        payload[rand_string()[:5]] = rand_value()

    return payload


# -------- request helper --------

def call(base, payload):
    try:
        r = requests.request(
            METHOD,
            base + ENDPOINT,
            json=payload,
            timeout=3
        )

        try:
            body = r.json()
        except:
            body = r.text

        return r.status_code, body

    except Exception as e:
        return "ERROR", str(e)


# -------- compare --------

def normalize(x):
    try:
        return json.dumps(x, sort_keys=True)
    except:
        return str(x)


for i in range(500):   # <- number of tests
    payload = random_payload()

    my = call(MY, payload)
    ref = call(REF, payload)

    if normalize(my) != normalize(ref):
        print("\n❌ MISMATCH FOUND")
        print("Payload:", payload)
        print("Mine:", my)
        print("Ref :", ref)
        break
    else:
        print("✅", i)