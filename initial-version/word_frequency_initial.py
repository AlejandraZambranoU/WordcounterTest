import sys

if len(sys.argv) < 2:
    print("Uso: python word_frequency.py archivo.txt")
    sys.exit()

archivo = sys.argv[1]

try:
    f = open(archivo, "r", encoding="utf-8")
    texto = f.read()
    f.close()
except:
    print("No se pudo abrir el archivo")
    sys.exit()


caracteres = 0

for letra in texto:
    if letra != "\n":
        if letra != "\r":
            caracteres = caracteres + 1


palabras = []
palabra_actual = ""

for letra in texto:

    if letra.isalnum() or letra == "'":
        palabra_actual = palabra_actual + letra.lower()

    else:
        if palabra_actual != "":
            palabras.append(palabra_actual)
            palabra_actual = ""

if palabra_actual != "":
    palabras.append(palabra_actual)


histograma = {}

for palabra in palabras:

    if palabra in histograma:
        histograma[palabra] = histograma[palabra] + 1

    else:
        histograma[palabra] = 1


ranking = []

for palabra in histograma:
    frecuencia = histograma[palabra]
    ranking.append([palabra, frecuencia])


for i in range(len(ranking)):

    for j in range(i + 1, len(ranking)):

        if ranking[j][1] > ranking[i][1]:
            temporal = ranking[i]
            ranking[i] = ranking[j]
            ranking[j] = temporal


print("Palabras:", len(palabras))
print("Caracteres:", caracteres)

for item in ranking:
    print(item[0] + ": " + str(item[1]))

# Mostrar histograma opcional
if "--bars" in sys.argv:

    print("")
    print("Histograma")

    ancho = 0

    for item in ranking:

        if len(item[0]) > ancho:
            ancho = len(item[0])

    for item in ranking:

        palabra = item[0]
        frecuencia = item[1]

        espacios = ancho - len(palabra)

        barra = ""

        for i in range(frecuencia):
            barra = barra + "*"

        print(palabra + (" " * espacios) + " | " + barra + " " + str(frecuencia))
