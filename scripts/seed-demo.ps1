# Cree des evenements de demonstration (fictifs) dans la base locale.
# Pratique apres nettoyer-donnees-test.ps1 : l'accueil du site n'est plus vide.
# Relancer le script remplace le jeu precedent. Les comptes d'organisateurs crees
# sont fictifs (@demo.parterre.example) et ne peuvent pas se connecter.
# Usage : .\scripts\seed-demo.ps1
$sql = Join-Path $PSScriptRoot 'seed-demo.sql'

# Le fichier est copie dans le conteneur pour garder les accents (UTF-8) intacts.
docker cp $sql billetterie-db:/tmp/seed-demo.sql
if ($LASTEXITCODE -ne 0) { Write-Host "docker cp a echoue : le conteneur billetterie-db est-il demarre ?" -ForegroundColor Red; return }

docker exec billetterie-db sh -c 'psql -U "$POSTGRES_USER" -d billetterie -v ON_ERROR_STOP=1 -f /tmp/seed-demo.sql; code=$?; rm -f /tmp/seed-demo.sql; exit $code'
if ($LASTEXITCODE -ne 0) { Write-Host "Le jeu de demonstration n'a pas pu etre cree." -ForegroundColor Red; return }
Write-Host "Evenements de demonstration crees." -ForegroundColor Green
