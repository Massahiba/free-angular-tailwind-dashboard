import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

/**
 * Interface représentant une direction/département
 * Contient uniquement le libellé comme champ modifiable
 */
export interface Direction {
  id?: number;                    // Identifiant unique (généré par le backend)
  libelle: string;               // Nom de la direction (unique)
  date_creation?: string;         // Date de création (gérée par le backend)
  date_modification?: string;     // Date de dernière modification (gérée par le backend)
  cree_par?: number;             // ID de l'utilisateur créateur
  modifie_par?: number;          // ID de l'utilisateur modificateur
}

/**
 * Interface représentant la réponse paginée de l'API Django
 * Django REST Framework retourne toujours les listes dans ce format
 */
interface PaginatedResponse<T> {
  count: number;              // Nombre total d'enregistrements
  next: string | null;        // URL de la page suivante (null si dernière page)
  previous: string | null;    // URL de la page précédente (null si première page)
  results: T[];               // Tableau des résultats de la page actuelle
}

/**
 * Service pour gérer les opérations CRUD sur les directions
 * Communique avec l'API Django REST Framework
 */
@Injectable({
  providedIn: 'root'
})
export class DirectionService {
  /** URL de base de l'API Django pour les directions */
  private apiUrl = 'http://localhost:8000/api/directions';

  constructor(private http: HttpClient) {}

  /**
   * Récupère toutes les directions depuis l'API
   * @returns Observable contenant un tableau de directions
   */
  getAll(): Observable<Direction[]> {
    return this.http.get<PaginatedResponse<Direction>>(this.apiUrl + '/')
      .pipe(map(response => response.results));  // Extraction uniquement du tableau results
  }

  /**
   * Récupère une direction spécifique par son ID
   * @param id Identifiant de la direction
   * @returns Observable contenant la direction
   */
  getById(id: number): Observable<Direction> {
    return this.http.get<Direction>(`${this.apiUrl}/${id}/`);
  }

  /**
   * Crée une nouvelle direction dans la base de données
   * @param direction Données de la direction à créer
   * @returns Observable contenant la direction créée (avec son ID généré)
   */
  create(direction: Direction): Observable<Direction> {
    return this.http.post<Direction>(this.apiUrl + '/', direction);
  }

  /**
   * Met à jour une direction existante
   * @param id Identifiant de la direction à modifier
   * @param direction Nouvelles données de la direction
   * @returns Observable contenant la direction mise à jour
   */
  update(id: number, direction: Direction): Observable<Direction> {
    return this.http.put<Direction>(`${this.apiUrl}/${id}/`, direction);
  }

  /**
   * Supprime une direction de la base de données
   * Note: La suppression peut échouer si la direction est utilisée par des missions
   * @param id Identifiant de la direction à supprimer
   * @returns Observable vide (void)
   */
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}/`);
  }
}
