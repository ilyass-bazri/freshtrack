// jsdom has no <dialog> methods; ConfirmDialog only needs open/close to toggle.
HTMLDialogElement.prototype.showModal = function showModal() { this.open = true }
HTMLDialogElement.prototype.close = function close() { this.open = false }
