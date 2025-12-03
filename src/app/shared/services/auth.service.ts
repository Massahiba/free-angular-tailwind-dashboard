import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject, tap, map, catchError } from 'rxjs';
import { throwError } from 'rxjs';

/**
 * Interface pour les tokens JWT
 */
export interface TokenResponse {
  access: string;
  refresh: string;
}

/**
 * Interface pour les données de login
 */
export interface LoginRequest {
  username: string;
  password: string;
}

/**
 * Interface pour les données de registration
 */
export interface RegisterRequest {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  password: string;
  telephone?: string;
}

/**
 * Interface pour la réinitialisation du mot de passe
 */
export interface PasswordResetRequest {
  email: string;
}

/**
 * Interface pour la confirmation du mot de passe réinitialisé
 */
export interface PasswordResetConfirmRequest {
  uid: string;
  token: string;
  new_password: string;
  re_new_password: string;
}

/**
 * Interface pour l'utilisateur authentifié
 */
export interface AuthUser {
  id: number;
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
}

/**
 * Interface pour les réponses d'erreur
 */
export interface ApiErrorResponse {
  [key: string]: string | string[];
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  // URL de base de l'API
  private apiUrl = 'http://localhost:8000/api';
  
  // Token endpoints selon schema.json
  private tokenObtainUrl = `${this.apiUrl}/token/`;
  private tokenRefreshUrl = `${this.apiUrl}/token/refresh/`;
  private tokenVerifyUrl = `${this.apiUrl}/token/verify/`;
  
  // Auth endpoints
  private loginUrl = `${this.apiUrl}/token/`;
  private registerUrl = `${this.apiUrl}/utilisateurs/`;
  private meUrl = `${this.apiUrl}/utilisateurs/me/`;
  private passwordResetUrl = `${this.apiUrl}/password-reset/`;
  private passwordResetConfirmUrl = `${this.apiUrl}/password-reset/confirm/`;
  
  // BehaviorSubjects pour le state management
  private currentUserSubject = new BehaviorSubject<AuthUser | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();
  
  private isAuthenticatedSubject = new BehaviorSubject<boolean>(this.hasToken());
  public isAuthenticated$ = this.isAuthenticatedSubject.asObservable();
  
  private loadingSubject = new BehaviorSubject<boolean>(false);
  public loading$ = this.loadingSubject.asObservable();
  
  private errorSubject = new BehaviorSubject<string | null>(null);
  public error$ = this.errorSubject.asObservable();

  constructor(private http: HttpClient) {
    this.loadUserFromStorage();
  }

  /**
   * VÉRIFIER SI UN TOKEN EXISTE
   */
  private hasToken(): boolean {
    return !!this.getAccessToken();
  }

  /**
   * RÉCUPÉRER LE TOKEN D'ACCÈS
   */
  getAccessToken(): string | null {
    return localStorage.getItem('access_token');
  }

  /**
   * RÉCUPÉRER LE TOKEN DE RAFRAÎCHISSEMENT
   */
  getRefreshToken(): string | null {
    return localStorage.getItem('refresh_token');
  }

  /**
   * STOCKER LES TOKENS
   */
  private setTokens(tokens: TokenResponse): void {
    localStorage.setItem('access_token', tokens.access);
    localStorage.setItem('refresh_token', tokens.refresh);
    this.isAuthenticatedSubject.next(true);
  }

  /**
   * SUPPRIMER LES TOKENS
   */
  private clearTokens(): void {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('current_user');
    this.isAuthenticatedSubject.next(false);
    this.currentUserSubject.next(null);
  }

  /**
   * CHARGER L'UTILISATEUR DEPUIS LE STOCKAGE LOCAL
   */
  private loadUserFromStorage(): void {
    const userJson = localStorage.getItem('current_user');
    if (userJson) {
      try {
        const user = JSON.parse(userJson);
        this.currentUserSubject.next(user);
        this.isAuthenticatedSubject.next(true);
      } catch (error) {
        console.error('Erreur lors du chargement de l\'utilisateur:', error);
      }
    }
  }

  /**
   * CONNEXION (LOGIN)
   * @param credentials Identifiants (username et password)
   * @returns Observable<TokenResponse>
   */
  login(credentials: LoginRequest): Observable<TokenResponse> {
    this.loadingSubject.next(true);
    this.errorSubject.next(null);

    return this.http.post<TokenResponse>(this.loginUrl, credentials).pipe(
      tap((response) => {
        console.log('login() - Réponse reçue, tokens:', response);
        this.setTokens(response);
        console.log('login() - Tokens sauvegardés, appel getUserInfo()...');
        // Charger les infos utilisateur après login réussi
        this.getUserInfo().subscribe({
          next: (user) => console.log('login() - getUserInfo() réussi:', user),
          error: (err) => console.error('login() - getUserInfo() échoué:', err)
        });
        this.loadingSubject.next(false);
      }),
      catchError((error) => {
        this.handleError(error);
        this.loadingSubject.next(false);
        return throwError(() => error);
      })
    );
  }

  /**
   * INSCRIPTION (REGISTER)
   * @param data Données d'inscription
   * @returns Observable<AuthUser>
   */
  register(data: RegisterRequest): Observable<AuthUser> {
    this.loadingSubject.next(true);
    this.errorSubject.next(null);

    return this.http.post<AuthUser>(this.registerUrl, data).pipe(
      tap((user) => {
        this.loadingSubject.next(false);
      }),
      catchError((error) => {
        this.handleError(error);
        this.loadingSubject.next(false);
        return throwError(() => error);
      })
    );
  }

  /**
   * RÉCUPÉRER LES INFOS DE L'UTILISATEUR CONNECTÉ
   * @returns Observable<AuthUser>
   */
  getUserInfo(): Observable<AuthUser> {
    const token = this.getAccessToken();
    console.log('getUserInfo() - Token présent:', token ? 'OUI' : 'NON');
    if (token) {
      console.log('getUserInfo() - Token:', token.substring(0, 20) + '...');
    }
    
    return this.http.get<AuthUser>(this.meUrl).pipe(
      tap((user) => {
        console.log('getUserInfo() - Utilisateur récupéré:', user);
        this.currentUserSubject.next(user);
        localStorage.setItem('current_user', JSON.stringify(user));
      }),
      catchError((error) => {
        console.error('Erreur lors de la récupération des infos utilisateur:', error);
        console.error('getUserInfo() - URL appelée:', this.meUrl);
        console.error('getUserInfo() - Token au moment de l\'erreur:', this.getAccessToken() ? 'présent' : 'absent');
        return throwError(() => error);
      })
    );
  }

  /**
   * DÉCONNEXION (LOGOUT)
   */
  logout(): void {
    this.clearTokens();
  }

  /**
   * RAFRAÎCHIR LE TOKEN D'ACCÈS
   * @returns Observable<TokenResponse>
   */
  refreshToken(): Observable<TokenResponse> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      return throwError(() => new Error('Pas de refresh token disponible'));
    }

    return this.http.post<TokenResponse>(this.tokenRefreshUrl, { 
      refresh: refreshToken 
    }).pipe(
      tap((response) => {
        this.setTokens(response);
      }),
      catchError((error) => {
        this.clearTokens();
        return throwError(() => error);
      })
    );
  }

  /**
   * VÉRIFIER LA VALIDITÉ DU TOKEN
   * @returns Observable<{valid: boolean}>
   */
  verifyToken(): Observable<{valid: boolean}> {
    const token = this.getAccessToken();
    if (!token) {
      return throwError(() => new Error('Pas de token disponible'));
    }

    return this.http.post<{valid: boolean}>(this.tokenVerifyUrl, { 
      token 
    }).pipe(
      catchError((error) => {
        if (error.status === 401) {
          this.clearTokens();
        }
        return throwError(() => error);
      })
    );
  }

  /**
   * DEMANDER LA RÉINITIALISATION DU MOT DE PASSE
   * @param email Email de l'utilisateur
   * @returns Observable<{detail: string}>
   */
  requestPasswordReset(username: string): Observable<{detail: string}> {
    this.loadingSubject.next(true);
    this.errorSubject.next(null);

    return this.http.post<{detail: string}>(this.passwordResetUrl, { 
      username 
    }).pipe(
      tap(() => {
        this.loadingSubject.next(false);
      }),
      catchError((error) => {
        this.handleError(error);
        this.loadingSubject.next(false);
        return throwError(() => error);
      })
    );
  }

  /**
   * CONFIRMER LA RÉINITIALISATION DU MOT DE PASSE
   * @param data Données de confirmation (uid, token, new_password)
   * @returns Observable<{detail: string}>
   */
  confirmPasswordReset(data: PasswordResetConfirmRequest): Observable<{detail: string}> {
    this.loadingSubject.next(true);
    this.errorSubject.next(null);

    return this.http.post<{detail: string}>(this.passwordResetConfirmUrl, data).pipe(
      tap(() => {
        this.loadingSubject.next(false);
      }),
      catchError((error) => {
        this.handleError(error);
        this.loadingSubject.next(false);
        return throwError(() => error);
      })
    );
  }

  /**
   * CHANGER LE MOT DE PASSE DE L'UTILISATEUR CONNECTÉ
   * @param currentPassword Mot de passe actuel
   * @param newPassword Nouveau mot de passe
   * @returns Observable<{detail: string}>
   */
  changePassword(currentPassword: string, newPassword: string): Observable<{detail: string}> {
    const userId = this.currentUserSubject.value?.id;
    if (!userId) {
      return throwError(() => new Error('Utilisateur non connecté'));
    }

    this.loadingSubject.next(true);
    this.errorSubject.next(null);

    return this.http.post<{detail: string}>(
      `${this.apiUrl}/utilisateurs/${userId}/changer_mot_de_passe/`,
      {
        current_password: currentPassword,
        new_password: newPassword,
        re_new_password: newPassword
      }
    ).pipe(
      tap(() => {
        this.loadingSubject.next(false);
      }),
      catchError((error) => {
        this.handleError(error);
        this.loadingSubject.next(false);
        return throwError(() => error);
      })
    );
  }

  /**
   * GETTER POUR L'UTILISATEUR COURANT
   */
  get currentUser(): AuthUser | null {
    return this.currentUserSubject.value;
  }

  /**
   * GETTER POUR L'ÉTAT D'AUTHENTIFICATION
   */
  get isAuthenticated(): boolean {
    return this.hasToken();
  }

  /**
   * GÉRER LES ERREURS
   */
  private handleError(error: any): void {
    let errorMessage = 'Une erreur est survenue';

    if (error.error instanceof ErrorEvent) {
      // Erreur côté client
      errorMessage = `Erreur: ${error.error.message}`;
    } else if (error.status) {
      // Erreur côté serveur
      switch (error.status) {
        case 400:
          if (error.error && typeof error.error === 'object') {
            // Créer un message d'erreur à partir des erreurs du formulaire
            const errors = Object.entries(error.error)
              .map(([key, value]) => {
                if (Array.isArray(value)) {
                  return `${key}: ${value.join(', ')}`;
                }
                return `${key}: ${value}`;
              })
              .join('; ');
            errorMessage = errors || 'Données invalides';
          } else {
            errorMessage = 'Données invalides. Veuillez vérifier vos informations.';
          }
          break;
        case 401:
          errorMessage = 'Identifiants incorrects. Veuillez réessayer.';
          break;
        case 403:
          errorMessage = 'Accès non autorisé.';
          break;
        case 404:
          errorMessage = 'Ressource non trouvée.';
          break;
        case 409:
          errorMessage = 'Ce compte existe déjà.';
          break;
        case 500:
          errorMessage = 'Erreur serveur. Veuillez réessayer plus tard.';
          break;
        default:
          errorMessage = `Erreur ${error.status}: ${error.error?.detail || error.statusText}`;
      }
    } else {
      errorMessage = 'Erreur de connexion. Veuillez vérifier votre internet.';
    }

    this.errorSubject.next(errorMessage);
    console.error('Erreur d\'authentification:', errorMessage, error);
  }

  /**
   * EFFACER LES ERREURS
   */
  clearError(): void {
    this.errorSubject.next(null);
  }
}
