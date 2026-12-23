"""Generate the demo pet profiles shown on the public FurGuard & Care site.

Why synthetic: the Kaggle competition data may not be redistributed, so the public
app never shows a real listing. Every profile below is invented by sampling from
hand-set distributions written in this file (no row, name, text or photo comes
from Kaggle). The long-stay risk is NOT stored here: the browser computes it live
with the same model a shelter would use.

Usage: python scripts/make_synthetic_pets.py  ->  docs/pets.json
"""
import json
import random
import re
from pathlib import Path

SEED = 7
N_PETS = 48
rng = random.Random(SEED)

CAT_NAMES = ["Mochi", "Oreo", "Kiki", "Tofu", "Milo", "Luna", "Boba", "Coco", "Pumpkin", "Snowy", "Tiger", "Ginger",
             "Mimi", "Sushi", "Peanut", "Shadow", "Bijou", "Kaya", "Nasi", "Comel", "Pepper", "Olive", "Bubu", "Ketupat", "Lychee", "Socks"]
DOG_NAMES = ["Bruno", "Lucky", "Max", "Bella", "Rocky", "Daisy", "Kopi", "Teddy", "Buddy", "Lola", "Hitam", "Brownie",
             "Simba", "Rusty", "Sandy", "Duke", "Momo", "Coffee", "Biscuit", "Ah Boy", "Rex", "Honey", "Coklat", "Sultan", "Ranger", "Pixie"]
COLORS = {1: "black", 2: "brown", 3: "golden", 4: "yellow", 5: "cream", 6: "gray", 7: "white"}
STATES = [(41326, 0.45), (41401, 0.25), (41327, 0.08), (41336, 0.07), (41330, 0.05), (41332, 0.04), (41324, 0.03), (41345, 0.03)]

def pick(weighted):
    r, acc = rng.random(), 0.0
    for value, w in weighted:
        acc += w
        if r <= acc:
            return value
    return weighted[-1][0]

def age_months():
    # Many kittens and puppies, a real tail of adults and seniors
    return pick([(rng.randint(1, 3), 0.35), (rng.randint(4, 11), 0.2), (rng.randint(12, 47), 0.25), (rng.randint(48, 144), 0.2)])

def describe(p):
    who = "kitten" if p["type"] == 2 and p["age_months"] < 12 else "puppy" if p["age_months"] < 12 else "cat" if p["type"] == 2 else "dog"
    years = p["age_months"] // 12
    age_txt = f"{p['age_months']}-month-old" if p["age_months"] < 24 else f"{years}-year-old"
    traits = rng.sample(["gentle", "playful", "shy at first", "very affectionate", "calm", "curious", "loyal", "chatty",
                         "good with children", "used to other pets"], 2)
    lines = [f"{p['name'] or 'This ' + who} is a {age_txt} {COLORS[p['color1']]} {who}, {traits[0]} and {traits[1]}."]
    if p["health"] == 2:
        lines.append(rng.choice(["Recovering from a minor leg injury, walks well now.", "Had a small skin infection, now under treatment."]))
    if p["health"] == 3:
        lines.append(rng.choice(["Lost a back leg after an accident but gets around happily on three legs.",
                                 "Blind in one eye, needs a calm indoor home."]))
    if p["vaccinated"] == 1:
        lines.append("Vaccinated and dewormed.")
    if p["age_months"] >= 72:
        lines.append("A senior who just wants a quiet sofa and someone to come home to.")
    if rng.random() < 0.5:
        lines.append(rng.choice(["Rescued from the street near a wet market.", "Surrendered when the family moved abroad.",
                                 "Found as a stray outside a shop.", "Has been at the shelter for a while now."]))
    return " ".join(lines[: rng.choice([1, 2, 3, 4])])

pets = []
used = set()
for i in range(N_PETS):
    t = 1 if i % 2 == 0 else 2
    names = DOG_NAMES if t == 1 else CAT_NAMES
    name = rng.choice([n for n in names if n not in used] or names)
    used.add(name)
    age = age_months()
    health = pick([(1, 0.82), (2, 0.12), (3, 0.06)])
    if t == 2:
        breed1 = pick([(266, 0.65), (265, 0.23), (264, 0.12)])  # domestic short / medium / long hair
    else:
        breed1 = 307  # mixed breed (the vast majority of PetFinder.my dogs)
    vacc = pick([(1, 0.45), (2, 0.4), (3, 0.15)])
    p = {
        "id": f"pet-{i + 1:02d}", "name": name, "type": t, "age_months": age,
        "gender": pick([(1, 0.5), (2, 0.5)]), "breed1": breed1, "breed2": 0,
        "color1": pick([(1, 0.25), (2, 0.25), (7, 0.15), (6, 0.12), (3, 0.1), (5, 0.08), (4, 0.05)]),
        "color2": pick([(0, 0.4), (7, 0.3), (2, 0.15), (1, 0.15)]),
        "maturity_size": pick([(2, 0.7), (1, 0.15), (3, 0.13), (4, 0.02)]),
        "fur_length": pick([(1, 0.6), (2, 0.33), (3, 0.07)]),
        "vaccinated": vacc, "dewormed": 1 if vacc == 1 else pick([(1, 0.4), (2, 0.45), (3, 0.15)]),
        "sterilized": pick([(1, 0.25 if age < 12 else 0.55), (2, 0.6 if age < 12 else 0.35), (3, 0.15 if age < 12 else 0.1)]),
        "health": health, "quantity": 1, "fee": pick([(0, 0.6), (50, 0.15), (100, 0.15), (200, 0.1)]),
        "photo_amt": pick([(1, 0.15), (2, 0.2), (3, 0.25), (5, 0.25), (8, 0.15)]), "video_amt": pick([(0, 0.9), (1, 0.1)]),
        "state": pick(STATES),
    }
    p["description"] = describe(p)
    pets.append(p)

# The three featured demo profiles of the brief (Bella, Milo, Lola). Their fields are set by hand;
# their risk is never set: the page computes it with the real model (all three about 77%).
FEATURED = {
    "Bella": {"age_months": 36, "gender": 2, "breed1": 307, "breed2": 0, "color1": 3, "color2": 0, "maturity_size": 2,
              "fur_length": 2, "vaccinated": 1, "dewormed": 1, "sterilized": 1, "health": 1, "quantity": 1, "fee": 200,
              "photo_amt": 1, "video_amt": 0, "state": 41336, "description": "Bella, 3 years old, gentle golden girl.",
              "raised_demo": 83, "photo": "img/bella.jpg", "photo_srcset": "img/bella-480.webp 480w, img/bella-933.webp 933w", "photo_credit": "Unsplash/Pexels", "photo_focus": "62% 34%"},
    "Milo": {"age_months": 72, "gender": 1, "breed1": 265, "breed2": 0, "color1": 1, "color2": 3, "color3": 7, "maturity_size": 2,
             "fur_length": 1, "vaccinated": 1, "dewormed": 1, "sterilized": 1, "health": 1, "quantity": 1, "fee": 100,
             "photo_amt": 3, "video_amt": 0, "state": 41327, "description": "Milo, adult cat, quiet.",
             "photo": "img/milo.jpg", "photo_srcset": "img/milo-720.webp 720w, img/milo-1400.webp 1400w", "photo_credit": "Unsplash/Pexels", "photo_focus": "70% 52%"},
    "Lola": {"age_months": 3, "gender": 2, "breed1": 307, "breed2": 0, "color1": 6, "color2": 7, "maturity_size": 2,
             "fur_length": 2, "vaccinated": 2, "dewormed": 2, "sterilized": 3, "health": 1, "quantity": 1, "fee": 200,
             "photo_amt": 1, "video_amt": 0, "state": 41324, "description": "Lola is a 3-month-old puppy.",
             "photo": "img/lola.jpg", "photo_srcset": "img/lola-480.webp 480w, img/lola-933.webp 933w", "photo_credit": "Unsplash/Pexels", "photo_focus": "60% 34%"},
}
# Other generated profiles that also have a photo (all CC0), chosen to match the profile's species, age and
# colour. Luna's second colour follows her photo; every other field is as generated.
def photo(name, width, credit, source, focus):
    return {"photo": f"img/{name}.jpg", "photo_srcset": f"img/{name}-480.webp 480w, img/{name}-{width}.webp {width}w",
            "photo_credit": f"{credit} (CC0)", "photo_source": source, "photo_focus": focus}
FEATURED.update({
    "Hitam": photo("hitam", 1024, "rawpixel", "https://www.rawpixel.com/image/3283283/free-photo-image-dog-retriever-labrador-animal", "64% 40%"),
    "Max": photo("max", 1024, "rawpixel", "https://www.rawpixel.com/image/5918163/image-background-public-domain-green", "62% 45%"),
    "Pepper": photo("pepper", 1024, "rawpixel", "https://www.rawpixel.com/image/6067693/free-public-domain-cc0-photo", "66% 45%"),
    "Luna": {"color2": 7, **photo("luna", 683, "Flickr", "https://www.flickr.com/photos/197021411@N02/52526139054", "50% 28%")},
    "Honey": photo("honey", 1024, "rawpixel", "https://www.rawpixel.com/image/3285614/free-photo-image-dog-animal-cute", "50% 45%"),
    "Coklat": photo("coklat", 960, "StockSnap", "https://stocksnap.io/photo/brown-puppy-7DWDQY7PEW", "55% 60%"),
})
for p in pets:
    if p["name"] in FEATURED:
        p.update(FEATURED[p["name"]])

# Keep each invented profile believable. Done after the draws, so the seed still gives the same pets.
for p in pets:
    p["description"] = re.sub(r"\ba (8|11|18)-", r"an \1-", p["description"])
    if p["age_months"] < 4:  # too young to be sterilised, or to have waited long
        if p["sterilized"] == 1:
            p["sterilized"] = 2
        p["description"] = p["description"].replace("Has been at the shelter for a while now.", "Arrived at the shelter with the litter.")

# Equal risks are shown in file order: list the featured profiles first, in the brief's order.
order = ["Bella", "Milo", "Lola"]
pets.sort(key=lambda p: order.index(p["name"]) if p["name"] in order else len(order))

out = Path(__file__).resolve().parents[1] / "docs" / "pets.json"
out.write_text(json.dumps({"note": "Synthetic demo profiles generated by scripts/make_synthetic_pets.py (seed 7). No Kaggle data.",
                           "pets": pets}, indent=1), encoding="utf-8")
print(f"wrote {len(pets)} pets to {out}")
