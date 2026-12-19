# Supprime les evenements crees par les scripts de test (tests*.ps1), puis les
# reservations devenues vides. Les autres evenements ne sont pas touches.
# Usage : .\scripts\nettoyer-donnees-test.ps1        (demande confirmation)
#         .\scripts\nettoyer-donnees-test.ps1 -Oui    (sans confirmation)
param([switch]$Oui)

function Sql($requete) {
    $requete | docker exec -i billetterie-db sh -c 'psql -U "$POSTGRES_USER" -d billetterie'
}

# Titres exacts utilises par tests.ps1, tests-admin.ps1 et tests-reservations.ps1
$titresTest = @'
'Concert reservation A', 'Concert brouillon B', 'Concert passe C', 'Concert paiement',
'Concert annulation', 'Concert expiration', 'Brouillon de orgaa pour M3',
'Interdit', 'Test', 'Evenement admin test'
'@

Write-Host "Evenements de test presents :" -ForegroundColor Cyan
Sql @"
SELECT "Titre", COUNT(*) AS nombre FROM "Evenements"
WHERE "Titre" IN ($titresTest) OR "Titre" LIKE 'Concert A modifi%'
GROUP BY "Titre" ORDER BY nombre DESC;
"@

Write-Host "Evenements qui seront conserves :" -ForegroundColor Cyan
Sql @"
SELECT "Titre", "Lieu", "DateDebut"::date AS date, "Statut" FROM "Evenements"
WHERE NOT ("Titre" IN ($titresTest) OR "Titre" LIKE 'Concert A modifi%')
ORDER BY "DateDebut";
"@

if (-not $Oui) {
    $reponse = Read-Host "Supprimer les evenements de test (billets compris) ? (o/N)"
    if ($reponse -notmatch '^[oOyY]') { Write-Host "Annule."; return }
}

# Les types de billet et les billets sont supprimes en cascade avec l'evenement.
Sql @"
DELETE FROM "Evenements"
WHERE "Titre" IN ($titresTest) OR "Titre" LIKE 'Concert A modifi%';
DELETE FROM "Reservations" WHERE "Id" NOT IN (SELECT "ReservationId" FROM "Billets");
"@
Write-Host "Termine." -ForegroundColor Green
