"""Genera solo archivos en un destino nuevo, sin actualizar referencias o hashes."""

import argparse
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

from .common import DATASET, FONT, ROOT, read_json

INK = "#243c50"
HEADERS = ("Determinación", "Resultado", "Unidad", "Referencia")


def page_items(case, page, number, layout):
    # Coordenadas desde arriba, compartidas por PDF e imagen, sin datos esperados.
    items = [(40, 34, 13, layout["legend"])]
    if case["kind"] == "empty":
        return items
    title = (
        "Receta ficticia" if case["kind"] == "prescription" else "Laboratorio de prueba"
    )
    items += [
        (40, 86, 24, title),
        (40, 125, 12, f"{case['id']}  /  Paciente ficticio ALFA"),
    ]
    for index, date in enumerate(page.get("dates", [])):
        items.append((40, 162 + index * 22, 12, f"{date['label']}: {date['text']}"))
    if case["kind"] == "prescription":
        items += [
            (40, 240, 14, "Indicación de prueba: producto ficticio X"),
            (40, 270, 12, "Sin dosis ni instrucciones terapéuticas."),
        ]
    else:
        items += [
            (x, layout["table_header_y"], 12, title)
            for x, title in zip(layout["columns_points"], HEADERS, strict=True)
        ]
        for index, row in enumerate(page.get("rows", [])):
            items += [
                (x, layout["first_row_y"] + index * layout["row_step"], 13, text)
                for x, text in zip(layout["columns_points"], row, strict=True)
                if text is not None
            ]
    items.append((40, 790, 11, f"Página {number} de {len(case['pages'])}"))
    return items


def raster_page(case, page, number, layout):
    width, height = layout["page_points"]
    scale = layout["raster_scale"]
    image = Image.new("RGB", (width * scale, height * scale), "white")
    draw = ImageDraw.Draw(image)
    for x, y, size, text in page_items(case, page, number, layout):
        font = ImageFont.truetype(str(FONT), size * scale)
        draw.text((x * scale, y * scale), text, fill=INK, font=font, anchor="lt")
    if case["kind"] == "unreadable":
        # Se destruye solo la tabla; leyenda y título quedan reconocibles.
        transform = case["transformations"]
        box = tuple(value * scale for value in transform["table_box_points"])
        table = image.crop(box).resize(
            tuple(transform["downsample_pixels"]), Image.Resampling.BOX
        )
        table = table.resize(
            (box[2] - box[0], box[3] - box[1]), Image.Resampling.NEAREST
        )
        image.paste(
            table.filter(ImageFilter.GaussianBlur(transform["blur_radius"])), box
        )
    return image


def generate(output: Path):
    output = output.resolve()
    if output.is_relative_to(ROOT):
        raise ValueError("Usar un directorio temporal fuera del repositorio.")
    output.mkdir(parents=True, exist_ok=True)
    if any(output.iterdir()):
        raise ValueError("El destino debe estar vacío; no se sobrescriben archivos.")
    definitions = read_json(DATASET / "definitions.json")
    layout = definitions["layout"]
    width, height = layout["page_points"]
    pdfmetrics.registerFont(TTFont("K2D", str(FONT)))
    for case in definitions["cases"]:
        path = output / case["filename"]
        if path.parent != output:
            raise ValueError("Nombre de archivo inválido.")
        if case["format"] in {"PNG", "JPEG"}:
            image = raster_page(case, case["pages"][0], 1, layout)
            transform = case["transformations"]
            if case["format"] == "JPEG":
                image = image.rotate(
                    transform["rotation_degrees"],
                    resample=Image.Resampling.BICUBIC,
                    expand=False,
                    fillcolor="white",
                )
                image.save(
                    path,
                    "JPEG",
                    quality=transform["quality"],
                    subsampling=0,
                    optimize=False,
                    progressive=False,
                )
            else:
                image.save(path, "PNG", optimize=False, compress_level=9)
            continue
        canvas = Canvas(
            str(path), pagesize=(width, height), invariant=1, pageCompression=1
        )
        canvas.setTitle(case["id"] + " - Documento ficticio")
        canvas.setAuthor("MEDLINK - conjunto ficticio")
        canvas.setCreator("MEDLINK laboratory_evaluation 1.0.0")
        for number, page in enumerate(case["pages"], 1):
            if case["kind"] == "raster_pdf":
                image = raster_page(case, page, number, layout)
                canvas.drawImage(ImageReader(image), 0, 0, width=width, height=height)
            else:
                canvas.setFillColor(INK)
                for x, y, size, text in page_items(case, page, number, layout):
                    canvas.setFont("K2D", size)
                    canvas.drawString(x, height - y - size, text)
            canvas.showPage()
        canvas.save()
    print(f"Generados {len(definitions['cases'])} archivos; referencias sin modificar.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", required=True, type=Path)
    generate(parser.parse_args().output)
