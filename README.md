# daily

Persönlicher Planer als Webapp: Tagesüberblick, Kalender, To-do-Listen und Notizbücher zum Tippen und Zeichnen.

Reines HTML, CSS und JavaScript ohne Build-Schritt. Einträge liegen im Browser (IndexedDB) und gleichen sich nach Eingabe des Geheimcodes über Firebase ab. Die Zugriffsregeln stehen in `firestore.rules`. In `js/vendor` liegt das Firebase-SDK (Apache-2.0).
