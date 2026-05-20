# TODO
- [ ] Corriger la visibilité des réservations : les utilisateurs (role='user') doivent voir les réservations des autres sur le calendrier/les créneaux.
- [ ] Fiabiliser le refresh front : s’assurer que la semaine et les statuts validés apparaissent immédiatement après création/validation (ou au pire avec un refresh robuste).
- [ ] Vérifier les filtres date semaine (date_debut/date_fin) et les aligner avec le format MySQL (YYYY-MM-DD) + éviter les incohérences côté front.
- [ ] Ajouter/ajuster tests manuels (scénarios) :
  - Créer une réservation validée puis en créer une nouvelle => aucune date/slot déjà validé ne doit “disparaître”/changer.
  - Un utilisateur doit voir les réservations des autres (statut validé) sur son calendrier.

