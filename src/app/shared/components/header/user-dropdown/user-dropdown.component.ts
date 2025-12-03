import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { DropdownComponent } from '../../ui/dropdown/dropdown.component';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { DropdownItemTwoComponent } from '../../ui/dropdown/dropdown-item/dropdown-item.component-two';
import { AuthService, AuthUser } from '../../../services/auth.service';
import { Subject, takeUntil } from 'rxjs';

@Component({
  selector: 'app-user-dropdown',
  templateUrl: './user-dropdown.component.html',
  imports:[CommonModule,RouterModule,DropdownComponent,DropdownItemTwoComponent]
})
export class UserDropdownComponent implements OnInit, OnDestroy {
  isOpen = false;
  currentUser: AuthUser | null = null;
  private destroy$ = new Subject<void>();
  private authService = inject(AuthService);
  private router = inject(Router);

  ngOnInit() {
    console.log('UserDropdownComponent - ngOnInit appelé');
    
    // S'abonner aux informations de l'utilisateur connecté
    this.authService.currentUser$.pipe(
      takeUntil(this.destroy$)
    ).subscribe(user => {
      console.log('UserDropdownComponent - Données utilisateur reçues:', user);
      this.currentUser = user;
      
      if (user) {
        console.log('Nom affiché:', this.userDisplayName);
        console.log('Email affiché:', this.userEmail);
      } else {
        console.log('Aucun utilisateur connecté');
      }
    });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get userDisplayName(): string {
    if (!this.currentUser) return '-----';
    
    // Afficher le prénom et nom si disponibles, sinon le username
    if (this.currentUser.first_name && this.currentUser.last_name) {
      return `${this.currentUser.first_name} ${this.currentUser.last_name}`;
    } else if (this.currentUser.first_name) {
      return this.currentUser.first_name;
    } else {
      return this.currentUser.username;
    }
  }

  get userEmail(): string {
    return this.currentUser?.email || '';
  }

  toggleDropdown() {
    console.log('toggleDropdown appelé, isOpen avant:', this.isOpen);
    this.isOpen = !this.isOpen;
    console.log('toggleDropdown appelé, isOpen après:', this.isOpen);
  }

  closeDropdown() {
    this.isOpen = false;
  }

  logout() {
    this.authService.logout();
    this.closeDropdown();
    this.router.navigate(['/signin']);
  }
}