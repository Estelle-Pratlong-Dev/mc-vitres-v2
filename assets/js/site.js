// Met à jour l'année du copyright sur toutes les pages, avec un texte de secours en HTML.
document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('[data-current-year]').forEach(function (element) {
    element.textContent = new Date().getFullYear();
  });
});
