let products = [];
let invoice = [];
let codeReader; // keep reference to stop later
let currentStream; // track camera stream

// Load products.csv automatically
window.onload = function() {
  fetch("products.csv")
    .then(response => response.text())
    .then(text => {
      const results = Papa.parse(text, { header: true, delimiter: ";" });
      products = results.data.filter(p => p.barcode); // skip empty rows
      populateCategories();
    })
    .catch(err => console.error("Error loading products.csv:", err));
};

// Populate category dropdown
function populateCategories() {
  const categories = [...new Set(products.map(p => p.category))];
  const select = document.getElementById("categoryFilter");
  categories.forEach(c => {
    if (c) {
      const option = document.createElement("option");
      option.value = c;
      option.textContent = c;
      select.appendChild(option);
    }
  });
}

// Search products
function searchProducts() {
  const query = document.getElementById("searchBox").value.toLowerCase();
  const category = document.getElementById("categoryFilter").value;
  const results = products.filter(p => {
    const matchesQuery =
      p.name.toLowerCase().includes(query) ||
      p.barcode.toLowerCase().includes(query);
    const matchesCategory = category ? p.category === category : true;
    return matchesQuery && matchesCategory;
  });
  renderProducts(results);
  searchBox.value = "";
}

// Render products
function renderProducts(list) {
  const tbody = document.querySelector("#productTable tbody");
  tbody.innerHTML = "";
  list.forEach(p => {
    const row = `<tr>
      <td>${p.barcode}</td>
      <td>${p.name}</td>
      <td>${p.description}</td>
      <td>${p.sellingPrice}</td>
      <td>${p.originalPrice}</td>
      <td>${p.category}</td>
      <td><button onclick="addToInvoice('${p.barcode}')">Add</button></td>
    </tr>`;
    tbody.innerHTML += row;
  });
}

// Add to invoice
// Add to invoice
function addToInvoice(barcode) {
  const product = products.find(p => p.barcode === barcode);
  if (product) {
    // Check if product already exists in invoice
    const existing = invoice.find(item => item.barcode === barcode);
    if (existing) {
      existing.qty += 1; // increase quantity
    } else {
      // add new product with qty = 1
      invoice.push({
        ...product,
        qty: 1
      });
    }
    renderInvoice();
  }
}

// Render invoice
function renderInvoice() {
  const tbody = document.querySelector("#invoiceTable tbody");
  tbody.innerHTML = "";
  let total = 0;
  invoice.forEach(p => {
    const subtotal = parseFloat(p.sellingPrice) * p.qty;
    tbody.innerHTML += `<tr>
      <td>${p.name}</td>
      <td>${p.description}</td>
      <td>${p.qty}</td>
      <td>${p.sellingPrice}</td>
      <td>${subtotal.toFixed(2)}</td>
    </tr>`;
    total += subtotal;
  });
  document.getElementById("total").innerText = total.toFixed(2);
}


// Print invoice
function printInvoice() {
  const invoiceElement = document.getElementById("invoiceTable");
  const totalElement = document.getElementById("total");

  // Build printable HTML with table + total
  const printContent = `
    <html>
      <head>
        <title>Invoice</title>
        <style>
          table { border-collapse: collapse; width: 100%; }
          th, td { border: 1px solid #000; padding: 8px; text-align: left; }
          h3 { margin-top: 20px; }
        </style>
      </head>
      <body>
        ${invoiceElement.outerHTML}
        <h3>Total: $${totalElement.innerText}</h3>
      </body>
    </html>
  `;

  const printWindow = window.open("", "", "width=800,height=600");
  printWindow.document.write(printContent);
  printWindow.document.close();
  printWindow.print();
}

// Start scanner
async function startScanner() {
  codeReader = new ZXing.BrowserMultiFormatReader();
  const video = document.getElementById("preview");
  try {
    await codeReader.decodeFromVideoDevice(null, video, (result, err) => {
      if (result) {
        alert("Scanned: " + result.text);
        // Put scanned code into search box
        document.getElementById("searchBox").value = result.text;
        // Stop scanner immediately so it only fires once
        stopScanner(video);
        // Trigger search automatically
        searchProducts();
      }
    });
    currentStream = video.srcObject;
  } catch (err) {
    console.error("Scanner error:", err);
  }
}

// Stop scanner
function stopScanner(video) {
  if (codeReader) {
    codeReader.reset();
  }
  if (currentStream) {
    currentStream.getTracks().forEach(track => track.stop());
    video.srcObject = null;
    currentStream = null;
  }
}
