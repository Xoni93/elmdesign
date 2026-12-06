"""Ajoute une empreinte (?v=xxxxxxxx) aux fichiers CSS/JS/images référencés dans les pages HTML.

Pourquoi : le domaine elmdesign.fr fait garder les CSS et JS 4 heures en cache par les
navigateurs. Sans empreinte, un visiteur peut recevoir la nouvelle page avec l'ancienne
feuille de style (c'est ce qui cassait l'écran de chargement). L'empreinte change dès que
le fichier change, donc le navigateur télécharge toujours la bonne version.

À lancer depuis la racine du site après chaque modification : python outils/versionner.py
"""
import hashlib, pathlib, re

RACINE = pathlib.Path(__file__).resolve().parent.parent
PAGES = ["index.html", "404.html", "mentions-legales.html", "confidentialite.html"]
MOTIFS = [
    re.compile(r'((?:href|src|poster)="/?)((?:css|js|assets)/[^"?#]+)(\?v=[0-9a-f]+)?(")'),
    re.compile(r'(url\()((?:assets)/[^)?#]+)(\?v=[0-9a-f]+)?(\))'),  # styles intégrés (écran de chargement)
    # listes d'images de la bande des réalisations : data-images="a.webp, b.webp"
    re.compile(r'((?:^|(?<=data-images=")|(?<=, ))\s*)(assets/[^",?#]+)(\?v=[0-9a-f]+)?((?=,|"))'),
]

def empreinte(chemin):
    return hashlib.sha1((RACINE / chemin).read_bytes()).hexdigest()[:8]

for page in PAGES:
    fichier = RACINE / page
    if not fichier.exists():
        continue
    texte = fichier.read_text(encoding="utf-8")
    def remplacer(m):
        chemin = m.group(2)
        if not (RACINE / chemin).exists():
            return m.group(0)
        return f"{m.group(1)}{chemin}?v={empreinte(chemin)}{m.group(4)}"
    nouveau = texte
    for motif in MOTIFS:
        nouveau = motif.sub(remplacer, nouveau)
    if nouveau != texte:
        fichier.write_text(nouveau, encoding="utf-8")
        print("mis à jour :", page)
