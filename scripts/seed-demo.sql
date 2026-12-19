-- Jeu de données de démonstration pour Parterre (fictif : aucun vrai artiste ni vrai compte).
-- Les dates sont calculées à partir d'aujourd'hui, heure de Paris : l'accueil n'est jamais vide.
-- Relancer ce fichier remplace le jeu précédent (les comptes se terminent par @demo.parterre.example).
SET client_encoding = 'UTF8';
BEGIN;

-- 1. Retire un éventuel jeu précédent (les types de billet et billets partent en cascade).
DELETE FROM "Evenements" WHERE "OrganisateurId" IN (
  SELECT o."Id" FROM "Organisateurs" o JOIN "Utilisateurs" u ON u."Id" = o."UtilisateurId"
  WHERE u."Email" LIKE '%@demo.parterre.example');
DELETE FROM "Organisateurs" WHERE "UtilisateurId" IN (
  SELECT "Id" FROM "Utilisateurs" WHERE "Email" LIKE '%@demo.parterre.example');
DELETE FROM "Utilisateurs" WHERE "Email" LIKE '%@demo.parterre.example';
DELETE FROM "Reservations" WHERE "Id" NOT IN (SELECT "ReservationId" FROM "Billets");

-- Jour décalé de j jours à partir d'aujourd'hui, à l'heure h (20.5 = 20 h 30), heure de Paris.
CREATE FUNCTION pg_temp.creneau(j int, h numeric) RETURNS timestamptz LANGUAGE sql AS $$
  SELECT (date_trunc('day', now() AT TIME ZONE 'Europe/Paris')
          + make_interval(days => j) + make_interval(mins => (h * 60)::int)) AT TIME ZONE 'Europe/Paris'
$$;

-- 2. Organisateurs (comptes fictifs, validés, qui ne peuvent pas se connecter).
-- Le nom affiché est « prénom nom », d'où les noms de structures coupés en deux.
CREATE TEMP TABLE d_org (cle text, prenom text, nom text,
  uid uuid DEFAULT gen_random_uuid(), oid uuid DEFAULT gen_random_uuid());
INSERT INTO d_org (cle, prenom, nom) VALUES
  ('pavillon',  'Théâtre',     'du Pavillon'),
  ('quinconces','Salle',       'des Quinconces'),
  ('ateliers',  'Collectif',   'Les Ateliers'),
  ('pleinchamp','Association', 'Plein Champ'),
  ('lumieres',  'Festival',    'Lumières d’hiver');

INSERT INTO "Utilisateurs" ("Id", "KeycloakId", "Email", "Prenom", "Nom")
  SELECT uid, 'demo-' || cle, cle || '@demo.parterre.example', prenom, nom FROM d_org;
INSERT INTO "Organisateurs" ("Id", "UtilisateurId", "StatutValidation", "DateValidation")
  SELECT oid, uid, 1, now() FROM d_org;   -- 1 = Valide

-- 3. Événements publiés (jour = décalage en jours, heure = début, duree = en heures).
CREATE TEMP TABLE d_evt (cle text, org text, titre text, descr text, lieu text,
  jour int, heure numeric, duree numeric, id uuid DEFAULT gen_random_uuid());
INSERT INTO d_evt (cle, org, titre, descr, lieu, jour, heure, duree) VALUES
 ('blues', 'ateliers', 'Blues & Bourbon Night',
  'Une soirée blues dans la grande salle du Hangar : trois groupes, un bar à whiskys et des places debout.
Ouverture des portes à 20 h 30.', 'Hangar 12, Clermont-Ferrand', 10, 21, 4),
 ('humour', 'ateliers', 'Rire d’hiver : soirée stand-up',
  'Cinq humoristes, douze minutes chacun, un présentateur qui s’en mêle. Placement libre.
Déconseillé aux moins de 12 ans.', 'Hangar 12, Clermont-Ferrand', 17, 21, 2),
 ('jazz', 'pavillon', 'Maëlle Aubert Trio',
  'Un trio piano, contrebasse, batterie : standards et compositions originales.
Portes à 19 h 30, placement libre, bar ouvert avant et après le concert.', 'Théâtre du Pavillon, Clermont-Ferrand', 24, 20, 2.5),
 ('cyber', 'ateliers', 'Conférence : la cybersécurité au quotidien',
  'Mots de passe, hameçonnage, mises à jour : les gestes qui comptent, présentés par des étudiants en réseaux et sécurité.
Entrée libre sur réservation, suivie d’un temps de questions.', 'Amphithéâtre Pascal, Clermont-Ferrand', 28, 18.5, 2),
 ('quatuor', 'quinconces', 'Quatuor Verlaine : Schubert et Ravel',
  'Le Quatuor Verlaine interprète « La jeune fille et la mort » de Schubert, puis le quatuor en fa majeur de Ravel.', 'Salle des Quinconces, Lyon', 31, 20.5, 2),
 ('songe', 'pavillon', 'Le Songe d’une nuit d’été',
  'La comédie de Shakespeare dans une mise en scène pour huit comédiens. Durée : 2 h avec entracte.', 'Théâtre du Pavillon, Clermont-Ferrand', 38, 20, 2),
 ('electro', 'ateliers', 'Nuit électro : Sous-sol',
  'Trois DJ sets, de la house à la techno, dans le sous-sol du Hangar. Majeurs uniquement, pièce d’identité demandée.', 'Hangar 12, Clermont-Ferrand', 45, 22, 6),
 ('brunch', 'pleinchamp', 'Brunch musical de saison',
  'Brunch de saison préparé par des producteurs locaux, avec un duo guitare et voix en direct.
Menu végétarien sur demande.', 'Jardin des Cèdres, Paris', 52, 11, 3),
 ('petitprince', 'pavillon', 'Le Petit Prince : spectacle jeune public',
  'Une adaptation musicale du conte de Saint-Exupéry, à partir de 5 ans. Durée : 1 h 15.', 'Théâtre du Pavillon, Clermont-Ferrand', 59, 15, 1.25),
 ('piano', 'quinconces', 'Récital de piano : Camille Roussel',
  'Camille Roussel joue Debussy, Satie et Chopin. Un récital d’une heure trente, sans entracte.', 'Salle des Quinconces, Lyon', 66, 19.5, 1.5),
 ('lumieres', 'lumieres', 'Lumières d’hiver : soirée d’ouverture',
  'Projections sur les façades, installations lumineuses et concert d’ouverture sur l’esplanade.
Une partie du programme se déroule en plein air : prévoyez des vêtements chauds.', 'Esplanade des Lumières, Lyon', 73, 18, 4),
 ('printemps', 'quinconces', 'Concert de printemps de l’Orchestre des Quinconces',
  'L’orchestre amateur fête le printemps avec la Symphonie n° 8 de Dvořák et des extraits de ballets de Tchaïkovski.', 'Salle des Quinconces, Lyon', 80, 20.5, 2);

INSERT INTO "Evenements" ("Id", "Titre", "Description", "Lieu", "DateDebut", "DateFin", "Statut", "OrganisateurId")
  SELECT e.id, e.titre, e.descr, e.lieu,
         pg_temp.creneau(e.jour, e.heure), pg_temp.creneau(e.jour, e.heure + e.duree),
         1, o.oid                         -- 1 = Publié
  FROM d_evt e JOIN d_org o ON o.cle = e.org;

-- 4. Types de billet : la plupart avec du stock, un presque complet, un épuisé.
CREATE TEMP TABLE d_bil (evt text, nom text, prix numeric, total int, vendu int);
INSERT INTO d_bil (evt, nom, prix, total, vendu) VALUES
 ('blues', 'Entrée', 18, 300, 120),               ('blues', 'Pass avec boisson', 25, 80, 31),
 ('humour', 'Plein tarif', 16, 150, 58),          ('humour', 'Tarif étudiant', 10, 40, 40),
 ('jazz', 'Placement libre', 22, 120, 34),        ('jazz', 'Carré or', 45, 60, 52),
 ('jazz', 'Tarif étudiant', 12, 30, 30),
 ('cyber', 'Entrée libre', 0, 200, 76),
 ('quatuor', 'Catégorie 1', 38, 80, 22),          ('quatuor', 'Catégorie 2', 26, 140, 45),
 ('quatuor', 'Tarif réduit', 15, 40, 9),
 ('songe', 'Plein tarif', 24, 180, 66),           ('songe', 'Tarif réduit', 16, 40, 12),
 ('electro', 'Prévente', 15, 400, 188),           ('electro', 'Prévente VIP', 35, 40, 38),
 ('brunch', 'Adulte', 28, 60, 17),                ('brunch', 'Enfant (jusqu’à 12 ans)', 12, 20, 6),
 ('petitprince', 'Adulte', 12, 100, 24),          ('petitprince', 'Enfant', 8, 120, 41),
 ('piano', 'Plein tarif', 20, 150, 12),           ('piano', 'Tarif étudiant', 8, 30, 4),
 ('lumieres', 'Entrée libre', 0, 1000, 215),      ('lumieres', 'Concert d’ouverture', 12, 500, 130),
 ('printemps', 'Plein tarif', 14, 250, 0),        ('printemps', 'Tarif réduit', 8, 60, 0);

INSERT INTO "TypeBillets" ("Id", "EvenementId", "Nom", "Prix", "QuantiteTotale", "QuantiteVendue")
  SELECT gen_random_uuid(), e.id, b.nom, b.prix, b.total, b.vendu
  FROM d_bil b JOIN d_evt e ON e.cle = b.evt;

COMMIT;

-- Résumé
SELECT to_char(e."DateDebut" AT TIME ZONE 'Europe/Paris', 'DD/MM/YYYY HH24"h"MI') AS debut,
       e."Titre", e."Lieu", COUNT(t.*) AS types_de_billet
FROM "Evenements" e JOIN "TypeBillets" t ON t."EvenementId" = e."Id"
WHERE e."OrganisateurId" IN (SELECT "Id" FROM "Organisateurs" WHERE "UtilisateurId" IN
        (SELECT "Id" FROM "Utilisateurs" WHERE "Email" LIKE '%@demo.parterre.example'))
GROUP BY e."Id" ORDER BY e."DateDebut";
