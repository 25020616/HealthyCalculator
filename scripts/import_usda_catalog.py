"""Rebuild public/usda-catalog.json from the pinned USDA FoodData Central releases.

Run: python scripts/import_usda_catalog.py
Optional: --archive-dir PATH uses the original ZIPs stored at PATH.
Release page: https://fdc.nal.usda.gov/download-datasets/
"""

import argparse
import csv
from io import TextIOWrapper
import json
from math import isfinite
from pathlib import Path
from shutil import copyfileobj
from tempfile import TemporaryDirectory
from urllib.request import urlopen
from zipfile import ZipFile


BASE_URL = "https://fdc.nal.usda.gov/fdc-datasets/"
RELEASES = {"sr": "2018-04", "survey": "2021–2023", "foundation": "2026-10"}
ARCHIVES = {
    "sr": "FoodData_Central_sr_legacy_food_csv_2018-04.zip",
    "survey": "FoodData_Central_survey_food_json_2024-10-31.zip",
    "foundation": "FoodData_Central_foundation_food_json_2026-10-29.zip",
}
JSON_KEYS = {"survey": "SurveyFoods", "foundation": "FoundationFoods"}
ENERGY_IDS = (1008, 2048, 2047)
MACRO_IDS = (1003, 1005, 1004, 1079)  # Protein, carbohydrates, fat, dietary fiber
UNITS = {**dict.fromkeys(ENERGY_IDS, "kcal"), **dict.fromkeys(MACRO_IDS, "g")}
OUTPUT = Path(__file__).resolve().parents[1] / "public" / "usda-catalog.json"


def read_csv_member(archive, filename):
    member = next(name for name in archive.namelist() if name.endswith("/" + filename))
    with archive.open(member) as data, TextIOWrapper(data, encoding="utf-8-sig", newline="") as text:
        yield from csv.DictReader(text)


def add_amount(amounts, fdc_id, nutrient_id, unit, raw_amount):
    if unit.casefold() != UNITS[nutrient_id]:
        raise ValueError(f"Unexpected unit {unit!r} for FDC {fdc_id}, nutrient {nutrient_id}")
    if raw_amount in (None, ""):
        return
    amount = float(raw_amount)
    # Carbohydrate by difference can produce a negative residual when the measured
    # components sum to more than 100 g. That residual is unavailable for tracking.
    if nutrient_id == 1005 and amount < 0 and isfinite(amount):
        return
    if not isfinite(amount) or amount < 0:
        raise ValueError(f"Invalid nutrient amount {raw_amount!r} for FDC {fdc_id}, nutrient {nutrient_id}")
    if nutrient_id in amounts and amounts[nutrient_id] != amount:
        raise ValueError(f"Conflicting amounts for FDC {fdc_id}, nutrient {nutrient_id}")
    amounts[nutrient_id] = int(amount) if amount.is_integer() else amount


def make_row(fdc_id, source, description, amounts):
    # Use USDA's kcal field where available, then specific/general Atwater values.
    # Published zeros are valid data, and an absent nutrient remains null.
    kcal = next((amounts[nutrient_id] for nutrient_id in ENERGY_IDS if nutrient_id in amounts), None)
    if not description.strip():
        raise ValueError(f"Missing description for FDC {fdc_id}")
    return [fdc_id, source, description.strip(), kcal, *(amounts.get(nutrient_id) for nutrient_id in MACRO_IDS)]


def read_sr(archive):
    foods = {int(row["fdc_id"]): row["description"] for row in read_csv_member(archive, "food.csv")}
    units = {int(row["id"]): row["unit_name"] for row in read_csv_member(archive, "nutrient.csv")}
    amounts = {fdc_id: {} for fdc_id in foods}
    for row in read_csv_member(archive, "food_nutrient.csv"):
        nutrient_id = int(row["nutrient_id"])
        if nutrient_id in UNITS:
            fdc_id = int(row["fdc_id"])
            add_amount(amounts[fdc_id], fdc_id, nutrient_id, units[nutrient_id], row["amount"])
    return [make_row(fdc_id, "sr", foods[fdc_id], amounts[fdc_id]) for fdc_id in sorted(foods)]


def read_json_foods(archive, source):
    member = next(name for name in archive.namelist() if name.endswith(".json"))
    with archive.open(member) as data:
        foods = json.load(data)[JSON_KEYS[source]]
    rows = []
    for food in sorted(foods, key=lambda food: food["fdcId"]):
        # Only the food-level per-100 g data. Portions and individual samples use separate fields.
        fdc_id = food["fdcId"]
        amounts = {}
        for record in food["foodNutrients"]:
            nutrient = record["nutrient"]
            nutrient_id = nutrient["id"]
            if nutrient_id in UNITS:
                add_amount(amounts, fdc_id, nutrient_id, nutrient["unitName"], record.get("amount"))
        rows.append(make_row(fdc_id, source, food["description"], amounts))
    return rows


def build_catalog(archive_dir):
    foods = []
    for source, filename in ARCHIVES.items():
        with ZipFile(archive_dir / filename) as archive:
            rows = read_sr(archive) if source == "sr" else read_json_foods(archive, source)
        foods.extend(rows)
        missing_kcal = sum(row[3] is None for row in rows)
        print(f"{source}: {len(rows):,} foods ({missing_kcal:,} without published kcal)")
    if len({row[0] for row in foods}) != len(foods):
        raise ValueError("Duplicate FDC IDs in the releases")
    return {"version": 1, "releases": RELEASES, "foods": foods}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive-dir", type=Path, help="Read the official ZIPs from this directory")
    args = parser.parse_args()
    if args.archive_dir:
        catalog = build_catalog(args.archive_dir)
    else:
        with TemporaryDirectory(prefix="healthy-calculator-fdc-") as directory:
            archive_dir = Path(directory)
            for filename in ARCHIVES.values():
                with urlopen(BASE_URL + filename, timeout=60) as source, (archive_dir / filename).open("wb") as target:
                    copyfileobj(source, target)
            catalog = build_catalog(archive_dir)
    OUTPUT.write_bytes((json.dumps(catalog, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8"))
    print(f"Wrote {len(catalog['foods']):,} foods to {OUTPUT}")


if __name__ == "__main__":
    main()
