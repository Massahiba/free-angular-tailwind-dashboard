import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Panne {
  id?: number;
  vehicule: number | any;  // Peut être un number (PanneList) ou un objet (PanneDetail)
  vehicule_id?: number;    // ID pour writeOnly
  vehicule_immat?: string;
  vehicule_marque?: string;
  conducteur?: number | any;  // Peut être un number ou un objet (PanneDetail)
  conducteur_id?: number;     // ID pour writeOnly
  conducteur_nom?: string;    // Présent dans PanneList
  type_panne: 'MOTEUR' | 'FREINAGE' | 'ELECTRIQUE' | 'PNEUMATIQUE' | 'CLIMATISATION' | 'DIRECTION' | 'TRANSMISSION' | 'SUSPENSION' | 'ECLAIRAGE' | 'CARROSSERIE' | 'AUTRE';
  type_panne_display?: string;
  gravite: 'MINEURE' | 'MOYENNE' | 'GRAVE' | 'CRITIQUE';
  gravite_display?: string;
  description: string;
  date_signalement?: string;
  date_panne: string;
  lieu_panne: string;
  statut: 'SIGNALEE' | 'EN_COURS' | 'REPAREE' | 'EN_ATTENTE_PIECE' | 'NON_REPARABLE';
  statut_display?: string;
  garage?: string;
  facture?: string | File;
  date_reparation?: string;  // Date où le statut est passé à REPAREE
  jours_depuis_signalement?: number;
  est_en_retard?: boolean;
  duree_reparation?: number;
  date_creation?: string;
}

export interface PannePayload {
  vehicule: number;
  conducteur: number;
  type_panne: string;
  gravite: string;
  description: string;
  date_panne: string;
  lieu_panne: string;
  statut?: string;
  garage?: string;
  facture?: File;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

@Injectable({
  providedIn: 'root'
})
export class PanneService {
  private apiUrl = 'http://localhost:8000/api/pannes';

  constructor(private http: HttpClient) {}

  // CRUD operations
  getPannes(page: number = 1, search: string = ''): Observable<PaginatedResponse<Panne>> {
    let params = new HttpParams().set('page', page.toString());
    if (search) {
      params = params.set('search', search);
    }
    return this.http.get<PaginatedResponse<Panne>>(this.apiUrl + '/', { params });
  }

  getAll(): Observable<Panne[]> {
    return this.http.get<Panne[]>(this.apiUrl + '/');
  }

  getPanneById(id: number): Observable<Panne> {
    return this.http.get<Panne>(`${this.apiUrl}/${id}/`);
  }

  createPanne(panne: PannePayload): Observable<Panne> {
    // Si la panne contient une facture PDF, envoyer en FormData
    if (panne.facture && panne.facture instanceof File) {
      const formData = new FormData();
      // POST utilise 'vehicule' et 'conducteur' (sans _id)
      formData.append('vehicule', panne.vehicule.toString());
      formData.append('conducteur', panne.conducteur.toString());
      formData.append('type_panne', panne.type_panne);
      formData.append('gravite', panne.gravite);
      formData.append('description', panne.description);
      formData.append('date_panne', panne.date_panne);
      formData.append('lieu_panne', panne.lieu_panne);
      if (panne.statut) formData.append('statut', panne.statut);
      if (panne.garage) formData.append('garage', panne.garage);
      formData.append('facture', panne.facture);
      
      return this.http.post<Panne>(this.apiUrl + '/', formData);
    }
    
    // POST utilise 'vehicule' et 'conducteur' (sans _id) selon PanneCreate du schema
    const payload = {
      vehicule: panne.vehicule,
      conducteur: panne.conducteur,
      type_panne: panne.type_panne,
      gravite: panne.gravite,
      description: panne.description,
      date_panne: panne.date_panne,
      lieu_panne: panne.lieu_panne,
      statut: panne.statut,
      garage: panne.garage
    };
    
    return this.http.post<Panne>(this.apiUrl + '/', payload);
  }

  updatePanne(id: number, panne: PannePayload): Observable<Panne> {
    // Si la panne contient une facture PDF, envoyer en FormData
    if (panne.facture && panne.facture instanceof File) {
      const formData = new FormData();
      formData.append('vehicule_id', panne.vehicule.toString());
      formData.append('conducteur_id', panne.conducteur.toString());
      formData.append('type_panne', panne.type_panne);
      formData.append('gravite', panne.gravite);
      formData.append('description', panne.description);
      formData.append('date_panne', panne.date_panne);
      formData.append('lieu_panne', panne.lieu_panne);
      if (panne.statut) formData.append('statut', panne.statut);
      if (panne.garage) formData.append('garage', panne.garage);
      formData.append('facture', panne.facture);
      
      return this.http.put<Panne>(`${this.apiUrl}/${id}/`, formData);
    }
    
    // Mapper les champs pour correspondre au backend Django
    const payload = {
      vehicule_id: panne.vehicule,
      conducteur_id: panne.conducteur,
      type_panne: panne.type_panne,
      gravite: panne.gravite,
      description: panne.description,
      date_panne: panne.date_panne,
      lieu_panne: panne.lieu_panne,
      statut: panne.statut,
      garage: panne.garage
    };
    
    return this.http.put<Panne>(`${this.apiUrl}/${id}/`, payload);
  }

  update(id: number, panne: PannePayload): Observable<Panne> {
    return this.updatePanne(id, panne);
  }

  deletePanne(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}/`);
  }

  // Filtres
  getPannesSignalees(): Observable<PaginatedResponse<Panne>> {
    return this.http.get<PaginatedResponse<Panne>>(`${this.apiUrl}/signalees/`);
  }

  getPannesEnCours(): Observable<PaginatedResponse<Panne>> {
    return this.http.get<PaginatedResponse<Panne>>(`${this.apiUrl}/en_cours/`);
  }

  getPannesCritiques(): Observable<PaginatedResponse<Panne>> {
    return this.http.get<PaginatedResponse<Panne>>(`${this.apiUrl}/critiques/`);
  }

  getPannesEnRetard(): Observable<PaginatedResponse<Panne>> {
    return this.http.get<PaginatedResponse<Panne>>(`${this.apiUrl}/en_retard/`);
  }

  // Actions
  changerStatut(id: number, statut: string): Observable<Panne> {
    return this.http.patch<Panne>(`${this.apiUrl}/${id}/changer_statut/`, { statut });
  }

  marquerReparee(id: number): Observable<Panne> {
    return this.http.post<Panne>(`${this.apiUrl}/${id}/marquer_reparee/`, {});
  }
}
