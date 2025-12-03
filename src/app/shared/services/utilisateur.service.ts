import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

// ============================================================
//  INTERFACE POUR LA PAGINATION DJANGO REST FRAMEWORK
// ============================================================
/**
 * Interface pour la réponse paginée de Django REST Framework
 */
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// ============================================================
//  INTERFACE UTILISATEUR (aligné avec le schéma Django)
// ============================================================
/**
 * Interface représentant un Utilisateur selon le schéma Django AbstractUser
 * 
 * Champs Django:
 * - id: BigAutoField (clé primaire)
 * - username: CharField unique (identifiant unique)
 * - email: EmailField unique
 * - first_name: CharField (prénom)
 * - last_name: CharField (nom)
 * - telephone: CharField (optionnel)
 * - password: CharField (hashed, ne jamais renvoyer par l'API)
 * - is_active: BooleanField (remplace "statut")
 * - is_staff: BooleanField (droits administrateur)
 * - is_superuser: BooleanField (super administrateur)
 * - date_joined: DateTimeField (auto)
 * - last_login: DateTimeField (auto)
 * - date_creation: DateTimeField (auto)
 * - date_modification: DateTimeField (auto)
 * - derniere_connexion: DateTimeField (auto)
 */
export interface Utilisateur {
  id?: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  telephone?: string;
  is_active: boolean;
  is_staff: boolean;
  is_superuser: boolean;
  date_joined?: string;
  last_login?: string;
  date_creation?: string;
  date_modification?: string;
  derniere_connexion?: string;
}

/**
 * Payload pour la création/modification d'utilisateur
 * (sans les champs auto-générés)
 */
export interface UtilisateurPayload {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  telephone?: string;
  is_active: boolean;
  is_staff: boolean;
  password?: string; // Seulement pour la création
}

@Injectable({
  providedIn: 'root'
})
export class UtilisateurService {

  //  URL de base de l'API Django
  private apiUrl = 'http://localhost:8000/api/utilisateurs';

  constructor(private http: HttpClient) {}

  // ============================================================
  //  OPÉRATIONS CRUD - CONNECTÉES À L'API DJANGO
  // ============================================================

  /**
   * RÉCUPÉRER TOUS LES UTILISATEURS
   * @returns Observable<Utilisateur[]> Liste de tous les utilisateurs
   */
  getUtilisateurs(): Observable<Utilisateur[]> {
    return this.http.get<PaginatedResponse<Utilisateur>>(this.apiUrl).pipe(
      map(response => response.results)
    );
  }

  /**
   * RÉCUPÉRER UN UTILISATEUR PAR ID
   * @param id ID de l'utilisateur
   * @returns Observable<Utilisateur> Les détails de l'utilisateur
   */
  getUtilisateur(id: number): Observable<Utilisateur> {
    return this.http.get<Utilisateur>(`${this.apiUrl}/${id}/`);
  }

  /**
   *  CRÉER UN NOUVEL UTILISATEUR
   * @param utilisateur Données de l'utilisateur à créer
   * @returns Observable<Utilisateur> Utilisateur créé avec ID généré
   */
  createUtilisateur(utilisateur: UtilisateurPayload): Observable<Utilisateur> {
    return this.http.post<Utilisateur>(this.apiUrl, utilisateur);
  }

  /**
   *  MODIFIER UN UTILISATEUR EXISTANT
   * @param id ID de l'utilisateur à modifier
   * @param utilisateur Données mises à jour
   * @returns Observable<Utilisateur> Utilisateur modifié
   */
  updateUtilisateur(id: number, utilisateur: Partial<UtilisateurPayload>): Observable<Utilisateur> {
    return this.http.put<Utilisateur>(`${this.apiUrl}/${id}/`, utilisateur);
  }

  /**
   *  SUPPRIMER UN UTILISATEUR
   * @param id ID de l'utilisateur à supprimer
   * @returns Observable<void> Confirmation de suppression
   */
  deleteUtilisateur(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}/`);
  }

  // ============================================================
  //  MÉTHODES UTILITAIRES
  // ============================================================

  /**
   *  FILTRER LES UTILISATEURS ACTIFS
   * @returns Observable<Utilisateur[]> Liste des utilisateurs actifs
   */
  getUtilisateursActifs(): Observable<Utilisateur[]> {
    return this.http.get<Utilisateur[]>(`${this.apiUrl}?is_active=true`);
  }

  /**
   *  FILTRER LES UTILISATEURS INACTIFS
   * @returns Observable<Utilisateur[]> Liste des utilisateurs inactifs
   */
  getUtilisateursInactifs(): Observable<Utilisateur[]> {
    return this.http.get<Utilisateur[]>(`${this.apiUrl}?is_active=false`);
  }

  /**
   * FILTRER LES ADMINISTRATEURS
   * @returns Observable<Utilisateur[]> Liste des administrateurs
   */
  getAdministrateurs(): Observable<Utilisateur[]> {
    return this.http.get<Utilisateur[]>(`${this.apiUrl}?is_staff=true`);
  }

  /**
   *  VÉRIFIER SI UN USERNAME EST DISPONIBLE
   * @param username Username à vérifier
   * @returns Observable<{available: boolean}>
   */
  checkUsernameAvailable(username: string): Observable<{available: boolean}> {
    return this.http.get<{available: boolean}>(`${this.apiUrl}/check-username/?username=${username}`);
  }

  /**
   *  VÉRIFIER SI UN EMAIL EST DISPONIBLE
   * @param email Email à vérifier
   * @returns Observable<{available: boolean}>
   */
  checkEmailAvailable(email: string): Observable<{available: boolean}> {
    return this.http.get<{available: boolean}>(`${this.apiUrl}/check-email/?email=${email}`);
  }
}
