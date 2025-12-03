import { CommonModule } from '@angular/common';
import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnInit,
  OnDestroy,
  OnChanges
} from '@angular/core';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './modal.component.html',
  styles: ``
})
export class ModalComponent implements OnInit, OnDestroy, OnChanges {

  @Input() isOpen = false;
  @Input() title = '';
  @Input() actionLabel = 'Sauvegarder';
  @Input() size: 'sm' | 'md' | 'lg' | 'xl' = 'md';
  @Input() isLoading = false;
  @Input() isDeleteModal = false;
  @Input() closeOnOverlayClick = true;
  @Input() showCloseButton = true;
  @Input() showFooter = true;
  
  @Output() close = new EventEmitter<void>();
  @Output() action = new EventEmitter<void>();

  ngOnInit() {
    if (this.isOpen) {
      document.body.style.overflow = 'hidden';
    }
  }

  ngOnDestroy() {
    document.body.style.overflow = 'unset';
  }

  ngOnChanges() {
    document.body.style.overflow = this.isOpen ? 'hidden' : 'unset';
  }

  onClose() {
    this.close.emit();
  }

  onAction() {
    this.action.emit();
  }

  onOverlayClick() {
    if (this.closeOnOverlayClick) {
      this.onClose();
    }
  }
}
