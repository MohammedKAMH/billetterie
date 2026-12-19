using Billetterie.Domain.Entities;
using System;
using System.Collections.Generic;
using System.Text;

namespace Billetterie.Application.DTOs
{
    public class EvenementOrganisateurDto
    {
        public Guid Id { get; set; }
        public string Titre { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string Lieu { get; set; } = string.Empty;
        public DateTime DateDebut { get; set; }
        public DateTime DateFin { get; set; }
        public EvenementStatut Statut { get; set; }
        public List<TypeBilletOrganisateurDto> TypesBillet { get; set; } = new();

    }
}
