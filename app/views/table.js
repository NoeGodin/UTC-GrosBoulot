function makeHeader(fields) {
    const header = document.createElement("thead");
    const header_row = document.createElement("tr");

    header.className = "table-light table-hover";

    for (let item_data of fields) {
        let item_element = document.createElement("th");
        item_element.scope = "col";
        item_element.textContent = item_data;

        header_row.appendChild(item_element);
    }

    header.appendChild(header_row);

    return header;
}

function makeRow(id, text_fields, extra_field_element) {
    const row = document.createElement("tr");
    const row_header = document.createElement("th");

    row_header.scope = "row";
    row_header.textContent = id;
    row.appendChild(row_header)

    for (let item_data of text_fields) {
        let item_element = document.createElement("td");
        item_element.textContent = item_data;

        row.appendChild(item_element);
    }

    if (extra_field_element != undefined)
        row.appendChild(extra_field_element);

    return row;
}

// TODO Make this functionnal instead of purely decorational
class NavTable extends HTMLElement {
    constructor() {
        super();
    }

    connectedCallback() {
        this.innerHTML = `
             <nav>
                <ul class="pagination justify-content-center">
                    <li class="page-item disabled">
                        <a class="page-link" href="#" aria-label="Précédent">
                            <span aria-hidden="true">&lt;</span>
                        </a>
                    </li>
                    <li class="page-item active"><a class="page-link" href="#">1</a></li>
                    <li class="page-item"><a class="page-link" href="#">2</a></li>
                    <li class="page-item"><a class="page-link" href="#">3</a></li>
                    <li class="page-item"><a class="page-link" href="#">4</a></li>
                    <li class="page-item">
                        <a class="page-link" href="#" aria-label="Suivant">
                            <span aria-hidden="true">&gt;</span>
                        </a>
                    </li>
                </ul>
            </nav>
        `;
    }
}

class ListingTable extends HTMLElement {
    constructor() {
        super();
    }

    extraFieldElement() {
        return undefined;
    }

    connectedCallback() {
        const table = document.createElement("table");
        const thead = makeHeader(this.getHeaderNames())
        const tbody = document.createElement("tbody");

        table.className = "table";
        table.appendChild(thead);

        let i = 1;
        for (let row_data of this.getRowsData()) {
            tbody.appendChild(makeRow(i++, row_data, this.extraFieldElement()));
        }

        table.appendChild(tbody);

        this.appendChild(table);
    }
}

class NormalOffresTable extends ListingTable {
    getHeaderNames() {
        return [
            "#",
            "Nom organisation",
            "Intitulé",
            "Lieu"
        ]
    }

    getRowsData() {
        return [
            ["Aaron Corp", "Business Manager", "13 rue de la bohetie"],
            ["Noé Corp", "Cuisinier", "12 avenue du maine"],
            ["Mc Donald", "Concierge", "13 rue georges politzer"],
        ]
    }
}

class RecruteurOffresTable extends ListingTable {
    getHeaderNames() {
        return [
            "#",
            "Intitulé",
            "Lieu",
            "Status"
        ]
    }

    getRowsData() {
        return [
            ["Business Manager", "13 rue de la bohetie"],
            ["Cuisinier", "12 avenue du maine"],
            ["Concierge", "13 rue georges politzer"],
        ]
    }

    extraFieldElement() {
        const extra_element = document.createElement("td");
        extra_element.className = "text-end";
        extra_element.innerHTML = `
            <span class="badge bg-danger">Expirée</span>
        `;

        return extra_element;
    }
}

class BackofficeUtilisateursTable extends ListingTable {
    getHeaderNames() {
        return [
            "#",
            "Email",
            "Nom",
            "Prénom",
            "Actions"
        ]
    }

    getRowsData() {
        return [
            ["aaron.randreth@mail.com", "Randreth", "Aaron"],
            ["noe.godin@mail.com", "Godin", "Noé"],
            ["pierrick.clause@mail.com", "Clause", "Pierrick"],
        ]
    }

    extraFieldElement() {
        const extra_element = document.createElement("td");
        extra_element.className = "text-end";
        extra_element.innerHTML = `
            <button class="btn btn-sm btn-link p-0 me-2"><i class="bi bi-pencil-square text-dark"></i></button>
            <button class="btn btn-sm btn-link p-0 me-2"><i class="bi bi-trash text-dark"></i></button>
            <button class="btn btn-sm btn-link p-0"><i class="bi bi-person text-dark"></i></button>
        `;

        return extra_element;
    }
}

customElements.define("nav-table", NavTable);
customElements.define("normal-offres-table", NormalOffresTable);
customElements.define("recruteur-offres-table", RecruteurOffresTable);
customElements.define("backoffice-utilisateurs-table", BackofficeUtilisateursTable);
