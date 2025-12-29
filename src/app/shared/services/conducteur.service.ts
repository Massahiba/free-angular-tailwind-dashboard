import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

// ============================================================
//  INTERFACE POUR LA PAGINATION DJANGO REST FRAMEWORK
// ============================================================
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// ============================================================
//  INTERFACE CONDUCTEUR (aligné avec le schéma Django)
// ============================================================
/**
 * Interface représentant un Conducteur selon le schéma Django
 * 
 * Endpoints disponibles:
 * - GET /api/conducteurs/ - Lister tous les conducteurs
 * - POST /api/conducteurs/ - Créer un nouveau conducteur
 * - GET /api/conducteurs/{id}/ - Détails d'un conducteur
 * - PUT /api/conducteurs/{id}/ - Modifier un conducteur
 * - GET /api/conducteurs/disponibles/ - Conducteurs disponibles
 * - GET /api/conducteurs/indisponibles/ - Conducteurs indisponibles
 * - GET /api/conducteurs/statistiques/ - Statistiques
 */
export interface Conducteur {
  id?: number;
  nom: string;
  prenom: string;
  telephone?: string;
  email?: string;
  nationalite: string;
  date_embauche?: string;
  statut: 'actif' | 'inactif';
  disponible: boolean;
  notes?: string;
  date_creation?: string;
  date_modification?: string;
}

export interface ConducteurStatistiques {
  total: number;
  disponibles: number;
  indisponibles: number;
  actifs: number;
  inactifs: number;
}

@Injectable({
  providedIn: 'root'
})
export class ConducteurService {

  // URL de base de l'API Django
  private apiUrl = 'http://localhost:8000/api/conducteurs';

  constructor(private http: HttpClient) {}

  // ============================================================
  //  OPÉRATIONS CRUD - CONNECTÉES À L'API DJANGO
  // ============================================================

  /**
   * RÉCUPÉRER TOUS LES CONDUCTEURS
   * @returns Observable<Conducteur[]> Liste de tous les conducteurs
   */
  getAll(): Observable<Conducteur[]> {
    return this.http.get<PaginatedResponse<Conducteur>>(`${this.apiUrl}/`).pipe(
      map(response => response.results)
    );
  }

  /**
   * RÉCUPÉRER TOUS LES CONDUCTEURS (ACTIFS ET INACTIFS)
   * Utile pour les formulaires d'édition où on doit afficher même les conducteurs inactifs
   * @returns Observable<Conducteur[]> Liste complète de tous les conducteurs
   */
  getAllWithInactive(): Observable<Conducteur[]> {
    // Ajouter un paramètre pour désactiver le filtre par défaut
    return this.http.get<PaginatedResponse<Conducteur>>(`${this.apiUrl}/?statut=all`).pipe(
      map(response => response.results)
    );
  }

  /**
   * RÉCUPÉRER UN CONDUCTEUR PAR ID
   * @param id ID du conducteur
   * @returns Observable<Conducteur> Les détails du conducteur
   */
  getById(id: number): Observable<Conducteur> {
    return this.http.get<Conducteur>(`${this.apiUrl}/${id}/`);
  }

  /**
   * CRÉER UN NOUVEAU CONDUCTEUR
   * @param conducteur Données du conducteur à créer
   * @returns Observable<Conducteur> Conducteur créé avec ID généré
   */
  create(conducteur: Conducteur): Observable<Conducteur> {
    return this.http.post<Conducteur>(`${this.apiUrl}/`, conducteur);
  }

  /**
   * MODIFIER UN CONDUCTEUR EXISTANT
   * @param id ID du conducteur à modifier
   * @param conducteur Données mises à jour
   * @returns Observable<Conducteur> Conducteur modifié
   */
  update(id: number, conducteur: Conducteur): Observable<Conducteur> {
    return this.http.put<Conducteur>(`${this.apiUrl}/${id}/`, conducteur);
  }

  /**
   * DÉSACTIVER UN CONDUCTEUR (Soft Delete)
   * Appelle l'endpoint backend pour marquer le conducteur comme inactif
   * au lieu de le supprimer définitivement
   * @param id ID du conducteur à désactiver
   * @returns Observable<Conducteur> Conducteur désactivé
   */
  delete(id: number): Observable<Conducteur> {
    return this.http.post<Conducteur>(`${this.apiUrl}/${id}/desactiver/`, {});
  }

  // ============================================================
  //  ENDPOINTS SPÉCIALISÉS
  // ============================================================

  /**
   * RÉCUPÉRER LES CONDUCTEURS DISPONIBLES
   * Endpoint: /api/conducteurs/?disponible=true
   * @returns Observable<Conducteur[]> Liste des conducteurs disponibles (disponible=true)
   */
  getDisponibles(): Observable<Conducteur[]> {
    return this.http.get<PaginatedResponse<Conducteur>>(`${this.apiUrl}/?disponible=true`).pipe(
      map(response => response.results)
    );
  }

  /**
   * RÉCUPÉRER LES CONDUCTEURS INDISPONIBLES
   * Endpoint: /api/conducteurs/?disponible=false
   * @returns Observable<Conducteur[]> Liste des conducteurs indisponibles (disponible=false)
   */
  getIndisponibles(): Observable<Conducteur[]> {
    return this.http.get<PaginatedResponse<Conducteur>>(`${this.apiUrl}/?disponible=false`).pipe(
      map(response => response.results)
    );
  }

  /**
   * RÉCUPÉRER LES STATISTIQUES DES CONDUCTEURS
   * Endpoint: /api/conducteurs/statistiques/
   * @returns Observable<ConducteurStatistiques> Statistiques des conducteurs
   */
  getStatistiques(): Observable<ConducteurStatistiques> {
    return this.http.get<ConducteurStatistiques>(`${this.apiUrl}/statistiques/`);
  }
}
