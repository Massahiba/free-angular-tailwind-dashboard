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
//  INTERFACE VIDANGE (aligné avec schema.json)
// ============================================================
/**
 * Interface représentant une Vidange selon le schéma Django
 * 
 * Champs Django:
 * - id: BigAutoField (clé primaire)
 * - vehicule: ForeignKey vers Vehicule (CASCADE)
 * - conducteur: ForeignKey vers Conducteur (PROTECT)
 * - date_vidange: DateField
 * - kilometrage_vidange: IntegerField (default=0)
 * - kilometrage_a_effectuer: IntegerField (default=5000)
 * - kilometrage_prochain: IntegerField (calculé, non éditable)
 * - type_huile: CharField (max_length=200, blank=True)
 * - date_creation: DateTimeField (auto_now_add)
 * - date_modification: DateTimeField (auto_now)
 * - cree_par: ForeignKey vers Utilisateur
 * - modifie_par: ForeignKey vers Utilisateur
 */
export interface Vidange {
  id?: number;
  vehicule: number;                   // ID du véhicule (ForeignKey)
  conducteur: number;                 // ID du conducteur (ForeignKey)
  date_vidange: string;               // Format: YYYY-MM-DD
  kilometrage_vidange: number;        // Kilométrage au moment de la vidange
  kilometrage_a_effectuer: number;    // Kilométrage avant la prochaine vidange (default: 5000)
  kilometrage_prochain?: number;      // Calculé automatiquement par le backend
  type_huile: string;                 // Type d'huile utilisée
  date_creation?: string;             // Auto-généré par le backend
  date_modification?: string;         // Auto-généré par le backend
  cree_par?: number;                  // ID de l'utilisateur créateur
  modifie_par?: number;               // ID de l'utilisateur modificateur
}

/**
 * Payload pour la création/modification d'une vidange
 * (sans les champs auto-générés)
 */
export interface VidangePayload {
  vehicule: number;
  conducteur: number;
  date_vidange: string;
  kilometrage_vidange: number;
  kilometrage_a_effectuer: number;
  kilometrage_prochain?: number;  // Calculé côté frontend
  type_huile: string;
}

@Injectable({
  providedIn: 'root'
})
export class VidangeService {

  /** 🔗 URL de base de l'API Django */
  private apiUrl = 'http://localhost:8000/api/vidanges';

  constructor(private http: HttpClient) {}

  // ============================================================
  //  OPÉRATIONS CRUD - CONNECTÉES À L'API DJANGO
  // ============================================================

  /**
   * 📄 RÉCUPÉRER TOUTES LES VIDANGES
   * @returns Observable<Vidange[]> Liste de toutes les vidanges
   */
  getVidanges(): Observable<Vidange[]> {
    return this.http.get<PaginatedResponse<Vidange>>(this.apiUrl + '/').pipe(
      map(response => response.results)
    );
  }

  /**
   * 🔍 RÉCUPÉRER UNE VIDANGE PAR ID
   * @param id ID de la vidange
   * @returns Observable<Vidange> La vidange correspondante
   */
  getVidangeById(id: number): Observable<Vidange> {
    return this.http.get<Vidange>(`${this.apiUrl}/${id}/`);
  }

  /**
   * ✏️ CRÉER UNE NOUVELLE VIDANGE
   * @param vidange Données de la vidange à créer
   * @returns Observable<Vidange> La vidange créée (avec son ID)
   */
  createVidange(vidange: VidangePayload): Observable<Vidange> {
    return this.http.post<Vidange>(this.apiUrl + '/', vidange);
  }

  /**
   * 🔄 METTRE À JOUR UNE VIDANGE EXISTANTE
   * @param id ID de la vidange à modifier
   * @param vidange Nouvelles données
   * @returns Observable<Vidange> La vidange mise à jour
   */
  updateVidange(id: number, vidange: Partial<VidangePayload>): Observable<Vidange> {
    return this.http.put<Vidange>(`${this.apiUrl}/${id}/`, vidange);
  }

  /**
   * 🗑️ SUPPRIMER UNE VIDANGE
   * @param id ID de la vidange à supprimer
   * @returns Observable<void>
   */
  deleteVidange(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}/`);
  }
}
