function headerNavLink(label, href) {
    const link_item = document.createElement("li");
    const link = document.createElement("a");

    link_item.className = "nav-item";
    link.className = "nav-link";

    link.href = href;
    link.textContent = label;

    link_item.appendChild(link);

    return link_item;
}

class LoggedUserHeader extends HTMLElement {
  constructor() {
    super();
  }

  connectedCallback() {
    this.innerHTML = `
        <header id="user-header" class="registered-user-header text-center">
        <nav class="navbar navbar-expand-md navbar-dark">
            <div class="container-fluid">
                <a class="navbar-brand d-md-none mx-auto" href="#">
                    Gros Boulot <i class="bi bi-badge-tm"></i>
                </a>

                <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarContent">
                    <span class="navbar-toggler-icon"></span>
                </button>

                <div class="collapse navbar-collapse" id="navbarContent">
                    <div class="row w-100 align-items-center">
                        <nav class="col-md-4">
                            <ul id="header-navigation" class="navbar-nav">
                            </ul>
                        </nav>

                        <div class="col-md-4 text-center d-none d-md-block">
                            <span class="navbar-text fw-bold">
                                Gros Boulot <i class="bi bi-badge-tm"></i>
                            </span>
                        </div>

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

    const header = document.getElementById("user-header");
    header.className += ", " + this.getHeaderClass();

    const navigation = document.getElementById("header-navigation");
    for (let link of this.getNavLinks()) {
        navigation.appendChild(headerNavLink(link.label, link.href));
    }
  }
}

class NormalUserHeader extends LoggedUserHeader {
    getHeaderClass() {
        return "normal-user-header";
    }

    getNavLinks() {
        return[
            {
                label: "Offres",
                href: ""
            },
            {
                label: "Mes Candidatures",
                href: ""
            }
        ];
    }
}
class RecruteurUserHeader extends LoggedUserHeader {
    getHeaderClass() {
        return "recruteur-user-header";
    }

    getNavLinks() {
        return[
            {
                label: "Offres",
                href: ""
            },
            {
                label: "Mes Candidatures",
                href: ""
            }
        ];
    }
}
class BackofficeUserHeader extends LoggedUserHeader {
    getHeaderClass() {
        return "backoffice-user-header";
    }

    getNavLinks() {
        return[
            {
                label: "Offres",
                href: ""
            },
            {
                label: "Mes Candidatures",
                href: ""
            }
        ];
    }
}

customElements.define("normal-user-header", NormalUserHeader);
customElements.define("recruteur-user-header", RecruteurUserHeader);
customElements.define("backoffice-user-header", BackofficeUserHeader);
