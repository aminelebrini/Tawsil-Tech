export type UserRole = 'admin' | 'client' | 'livreur' | 'destinataire';

export interface AuthUser {
  id: number;
  nom: string;
  email: string;
  role: UserRole | string;
}

export interface Zone {
  id: number;
  nom: string;
  code_postal?: string;
  ville?: string;
  description?: string;
}

export interface Livreur {
  id: number;
  nom: string;
  email?: string;
  telephone?: string;
  vehicule?: string;
  zone_id?: number | null;
  disponible?: boolean;
  statut?: string;
  user_id?: number | null;
}

export interface Destinataire {
  id: number;
  nom: string;
  email?: string;
  telephone?: string;
  adresse?: string;
  ville?: string;
  code_postal?: string;
  zone_id?: number | null;
}

export interface HistoriqueLivraison {
  id?: number;
  colis_id?: number;
  statut: string;
  commentaire?: string;
  localisation?: string;
  preuve_livraison?: string;
  date_evenement?: string;
  created_at?: string;
  timestamp?: string;
}

export interface Colis {
  id: number;
  numero_suivi: string;
  description?: string;
  poids?: number;
  statut: string;
  priorite?: string;
  adresse_livraison?: string;
  adresse?: string;
  zone_id?: number | null;
  client_id?: number | null;
  destinataire_id?: number | null;
  livreur_id?: number | null;
  preuve_livraison?: string | null;
  created_at?: string;
  updated_at?: string;
  date_creation?: string;
  date_livraison?: string;
  historique?: HistoriqueLivraison[];
  zone?: Zone;
  livreur?: Livreur;
  destinataire?: Destinataire;
}
