const qInput = document.getElementById('q');
const categoryInput = document.getElementById('category');
const minPriceInput = document.getElementById('minPrice');
const maxPriceInput = document.getElementById('maxPrice');
const searchBtn = document.getElementById('searchBtn');
const errorMsg = document.getElementById('errorMsg');
const resultsMeta = document.getElementById('resultsMeta');
const resultsArea = document.getElementById('resultsArea');

function getCategoryBadgeClass(category) {
  const map = { Furniture: 'furniture', Electronics: 'electronics', Stationery: 'stationery' };
  return 'badge badge--' + (map[category] || 'furniture');
}

function renderResults(data) {
  resultsMeta.hidden = false;

  if (data.results.length === 0) {
    resultsMeta.textContent = '0 results found';
    resultsArea.innerHTML = `
      <div class="no-results">
        <span class="icon">⊘</span>
        <h3>No results found</h3>
        <p>Try adjusting your filters or search term.</p>
      </div>`;
    return;
  }

  resultsMeta.textContent = `${data.count} result${data.count !== 1 ? 's' : ''} found`;

  const rows = data.results.map(item => `
    <tr>
      <td>${item.productName}</td>
      <td><span class="${getCategoryBadgeClass(item.category)}">${item.category}</span></td>
      <td class="price-cell">₹${item.price.toLocaleString('en-IN')}</td>
      <td>${item.supplier}</td>
    </tr>`).join('');

  resultsArea.innerHTML = `
    <div class="results-table-wrap">
      <table>
        <thead>
          <tr>
            <th>Product name</th>
            <th>Category</th>
            <th>Price</th>
            <th>Supplier</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

function showError(msg) {
  errorMsg.textContent = msg;
  errorMsg.hidden = false;
}

function clearError() {
  errorMsg.hidden = true;
  errorMsg.textContent = '';
}

async function doSearch() {
  clearError();
  resultsArea.innerHTML = '';
  resultsMeta.hidden = true;

  const q = qInput.value.trim();
  const category = categoryInput.value;
  const minPrice = minPriceInput.value;
  const maxPrice = maxPriceInput.value;

  // Client-side validation
  if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) {
    showError('Min price cannot be greater than max price.');
    return;
  }

  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (category) params.set('category', category);
  if (minPrice) params.set('minPrice', minPrice);
  if (maxPrice) params.set('maxPrice', maxPrice);

  searchBtn.disabled = true;
  searchBtn.textContent = 'Searching…';

  try {
    const res = await fetch(`/search?${params.toString()}`);
    const data = await res.json();

    if (!res.ok) {
      showError(data.message || 'Something went wrong. Please try again.');
      return;
    }

    renderResults(data);
  } catch (err) {
    showError('Could not reach the server. Make sure the backend is running.');
  } finally {
    searchBtn.disabled = false;
    searchBtn.textContent = 'Search';
  }
}

searchBtn.addEventListener('click', doSearch);

// Allow Enter key in inputs
[qInput, minPriceInput, maxPriceInput].forEach(el => {
  el.addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(); });
});

// Load all results on page load
doSearch();
