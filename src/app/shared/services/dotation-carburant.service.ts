import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

/**
 * Interface représentant une dotation de carburant (lecture)
 */
export interface DotationCarburant {
  id: number;
  montant: string;                    // Decimal en string selon l'API
  type_dotation: 'MISSION' | 'VILLE';
  mission?: number | null;            // ID de la mission (nullable)
  vehicule: number;                   // ID du véhicule
  mission_info?: string;              // Info formatée de la mission (readOnly)
  vehicule_immat?: string;            // Immatriculation du véhicule (readOnly)
  cree_par?: number | null;
  modifie_par?: number | null;
  cree_par_nom?: string;
  modifie_par_nom?: string;
  date_creation?: string;
  date_modification?: string;
}

/**
 * Interface pour la création/modification d'une dotation (écriture)
 */
export interface DotationCarburantPayload {
  mission?: number | null;
  vehicule: number;
  montant: string | number;           // Accepte string ou number
  type_dotation: 'MISSION' | 'VILLE';
}

/**
 * Interface pour la réponse paginée de l'API
 */
interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

/**
 * Service pour gérer les dotations de carburant
 * Communique avec l'API Django REST Framework
 */
@Injectable({
  providedIn: 'root'
})
export class DotationCarburantService {
  private apiUrl = 'http://localhost:8000/api/dotations-carburant';

  constructor(private http: HttpClient) {}

  /**
   * Récupère toutes les dotations de carburant (paginées)
   */
  getAll(params?: { 
    page?: number; 
    vehicule?: number;
    mission?: number;
    type_dotation?: 'MISSION' | 'VILLE';
  }): Observable<PaginatedResponse<DotationCarburant>> {
    let httpParams = new HttpParams();
    
    if (params?.page) {
      httpParams = httpParams.set('page', params.page.toString());
    }
    if (params?.vehicule) {
      httpParams = httpParams.set('vehicule', params.vehicule.toString());
    }
    if (params?.mission) {
      httpParams = httpParams.set('mission', params.mission.toString());
    }
    if (params?.type_dotation) {
      httpParams = httpParams.set('type_dotation', params.type_dotation);
    }

    return this.http.get<PaginatedResponse<DotationCarburant>>(`${this.apiUrl}/`, { params: httpParams });
  }

  /**
   * Récupère une dotation par son ID
   */
  getById(id: number): Observable<DotationCarburant> {
    return this.http.get<DotationCarburant>(`${this.apiUrl}/${id}/`);
  }

  /**
   * Crée une nouvelle dotation
   */
  create(dotation: DotationCarburantPayload): Observable<DotationCarburant> {
    return this.http.post<DotationCarburant>(`${this.apiUrl}/`, dotation);
  }

  /**
   * Met à jour une dotation existante
   */
  update(id: number, dotation: DotationCarburantPayload): Observable<DotationCarburant> {
    return this.http.put<DotationCarburant>(`${this.apiUrl}/${id}/`, dotation);
  }

  /**
   * Supprime une dotation
   */
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}/`);
  }

  /**
   * Récupère les dotations de la semaine en cours
   */
  getCetteSemaine(): Observable<any> {
    return this.http.get(`${this.apiUrl}/cette_semaine/`);
  }

  /**
   * Récupère les statistiques par type
   */
  getParType(): Observable<any> {
    return this.http.get(`${this.apiUrl}/par_type/`);
  }

  /**
   * Récupère les dotations par véhicule
   */
  getParVehicule(): Observable<any> {
    return this.http.get(`${this.apiUrl}/par_vehicule/`);
  }

  /**
   * Génère un rapport détaillé
   */
  getRapportDetaille(dateDebut?: string, dateFin?: string): Observable<any> {
    let params = new HttpParams();
    if (dateDebut) params = params.set('date_debut', dateDebut);
    if (dateFin) params = params.set('date_fin', dateFin);
    
    return this.http.get(`${this.apiUrl}/rapport_detaille/`, { params });
  }
}
