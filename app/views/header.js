class LoggedUserHeader extends HTMLElement {
  constructor() {
    super();
  }

  connectedCallback() {
    this.innerHTML = `
        <header class="user-header registered-user-header text-center">
        <nav class="navbar navbar-expand-md navbar-dark bg-purple">
            <div class="container-fluid">
                <!-- Brand/logo that's always visible -->
                <a class="navbar-brand d-md-none mx-auto" href="#">
                    Gros Boulot <i class="bi bi-badge-tm"></i>
                </a>

                <!-- Hamburger toggle button for mobile -->
                <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarContent">
                    <span class="navbar-toggler-icon"></span>
                </button>

                <!-- Collapsible content -->
                <div class="collapse navbar-collapse" id="navbarContent">
                    <div class="row w-100 align-items-center">
                        <!-- Left navigation items -->
                        <div class="col-md-4">
                            <ul class="navbar-nav">
                                <li class="nav-item">
                                    <a class="nav-link active" href="#">Offres</a>
                                </li>
                                <li class="nav-item">
                                    <a class="nav-link" href="#">Mes candidatures</a>
                                </li>
                            </ul>
                        </div>

                        <!-- Center title (hidden on mobile, shown on md and up) -->
                        <div class="col-md-4 text-center d-none d-md-block">
                            <span class="navbar-text fw-bold">
                                Gros Boulot <i class="bi bi-badge-tm"></i>
                            </span>
                        </div>

                        <!-- Right icons -->
                        <div class="col-md-4 text-end">
                            <a href="#" class="nav-link d-inline-block text-white me-2">
                                <i class="bi bi-person"></i>
                            </a>
                            <a href="#" class="nav-link d-inline-block text-white">
                                <i class="bi bi-arrow-right-square"></i>
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </nav>
    </header>
    `
  }
}

customElements.define("logged-user-header", LoggedUserHeader);
