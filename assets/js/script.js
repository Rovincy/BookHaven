// Base API URL
const API_BASE = 'https://localhost:7240/api';

// Utility to normalize image URLs and handle errors
function normalizeImageUrl(image) {
  if (!image) return 'assets/images/placeholder.jpg';
  const normalized = image.replace(/\/\\\\/g, '/').replace(/\/\/\/+/g, '/');
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve(normalized);
    img.onerror = () => resolve('assets/images/placeholder.jpg');
    img.src = normalized;
  });
}

// Utility to render image
async function renderImage(image, alt) {
  const url = await normalizeImageUrl(image);
  return `<img src="${url}" alt="${alt}">`;
}

// Utility to show/hide loading spinner
function toggleLoading(show) {
  const loading = document.getElementById('loading');
  if (loading) loading.style.display = show ? 'block' : 'none';
}

// Update cart count in navbar
function updateCartCount() {
  const cart = JSON.parse(localStorage.getItem('cart')) || [];
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  document.querySelectorAll('#cartCount').forEach(el => {
    el.textContent = totalItems;
  });
}

// Manage client user session and UI elements
function updateClientUserDisplay() {
  const clientUser = JSON.parse(localStorage.getItem('clientUser'));
  const userNameEl = document.getElementById('userName');
  const loginLink = document.getElementById('loginLink');
  const signupLink = document.getElementById('signupLink');
  const logoutLink = document.getElementById('logoutLink');
  const cartLink = document.getElementById('cartLink');
  const historyLink = document.getElementById('historyLink'); // Added history link

  if (clientUser && clientUser.name) {
    userNameEl.textContent = `Welcome, ${clientUser.name}`;
    userNameEl.style.display = 'inline';
    loginLink.style.display = 'none';
    signupLink.style.display = 'none';
    logoutLink.style.display = 'inline';
    if (cartLink) cartLink.style.display = 'inline';
    if (historyLink) historyLink.style.display = 'inline'; // Show history link when logged in
  } else {
    userNameEl.style.display = 'none';
    loginLink.style.display = 'inline';
    signupLink.style.display = 'inline';
    logoutLink.style.display = 'none';
    if (cartLink) cartLink.style.display = 'none';
    if (historyLink) historyLink.style.display = 'none'; // Hide history link when not logged in
  }
}

// Handle login
async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;
  console.log('Login attempt:', { email });

  try {
    const response = await fetch(`${API_BASE}/ClientUsers/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Login failed');
    console.log('Login response:', data);
    localStorage.setItem('clientUser', JSON.stringify({
      id: data.id,
      name: data.name,
      email: data.email,
      phone: data.phone,
      token: data.token
    }));
    document.getElementById('loginModal').style.display = 'none';
    alert('Login successful!');
    updateClientUserDisplay();
    if (document.getElementById('recommendedBooks')) loadRecommendedBooks();
    if (window.location.pathname.includes('cart.html') || window.location.pathname.includes('clientHistory.html')) {
      window.location.reload(); // Reload cart or history page after login
    }
  } catch (error) {
    console.error('Login error:', error);
    alert(`Login failed: ${error.message}`);
  }
}

// Handle signup
async function handleSignup(e) {
  e.preventDefault();
  const name = document.getElementById('signupName').value;
  const email = document.getElementById('signupEmail').value;
  const phone = document.getElementById('signupPhone').value;
  const password = document.getElementById('signupPassword').value;
  console.log('Signup attempt:', { name, email, phone });

  try {
    const response = await fetch(`${API_BASE}/ClientUsers/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ name, email, phone, password })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Signup failed');
    console.log('Signup response:', data);
    localStorage.setItem('clientUser', JSON.stringify({
      id: data.id,
      name: data.name,
      email: data.email,
      phone: data.phone,
      token: data.token
    }));
    document.getElementById('signupModal').style.display = 'none';
    alert('Signup successful! You are now logged in.');
    updateClientUserDisplay();
    if (document.getElementById('recommendedBooks')) loadRecommendedBooks();
    if (window.location.pathname.includes('cart.html') || window.location.pathname.includes('clientHistory.html')) {
      window.location.reload(); // Reload cart or history page after signup
    }
  } catch (error) {
    console.error('Signup error:', error);
    alert(`Signup failed: ${error.message}`);
  }
}

// Handle logout
function handleLogout() {
  console.log('Logging out');
  localStorage.removeItem('clientUser');
  localStorage.removeItem('cart');
  updateClientUserDisplay();
  alert('Logged out successfully!');
  if (document.getElementById('recommendedBooks')) loadRecommendedBooks();
  if (window.location.pathname.includes('cart.html') || window.location.pathname.includes('clientHistory.html')) {
    window.location.href = 'index.html'; // Redirect from cart or history page on logout
  }
}

// Show quantity modal
async function showQuantityModal(book) {
  console.log('Showing quantity modal for book:', JSON.stringify(book, null, 2));
  const modal = document.getElementById('quantityModal');
  if (!modal) {
    console.error('Quantity modal not found');
    alert('Error: Quantity modal not available.');
    return;
  }
  if (!book) {
    console.error('No book data provided');
    alert('Error: Unable to load book details.');
    return;
  }

  const price = book.price != null && !isNaN(book.price) ? parseFloat(book.price) : 0;
  document.getElementById('quantityBookTitle').textContent = book.name ? book.name.trim() : 'Unknown Book';
  document.getElementById('quantityBookCategory').textContent = `Category: ${book.roomTypeName ? book.roomTypeName.trim() : 'Unknown'}`;
  document.getElementById('quantityBookPrice').textContent = `$${price.toFixed(2)}`;
  document.getElementById('quantityInput').value = 1;

  modal.style.display = 'flex';

  const confirmButton = document.getElementById('confirmAddToCart');
  confirmButton.onclick = () => {
    const quantity = parseInt(document.getElementById('quantityInput').value);
    console.log('Confirming add to cart with quantity:', quantity, 'Price:', price);
    if (quantity > 0) {
      addToCart(book, quantity);
      alert(`${book.name ? book.name.trim() : 'Unknown Book'} (x${quantity}) added to cart!`);
      modal.style.display = 'none';
      updateCartCount();
    } else {
      alert('Please enter a valid quantity.');
    }
  };

  document.querySelector('.close-button').onclick = () => {
    console.log('Closing quantity modal');
    modal.style.display = 'none';
  };
}

// Fetch book types (RoomsType)
async function fetchBookTypes() {
  try {
    const response = await fetch(`${API_BASE}/RoomsType`, {
      headers: { 'Accept': 'application/json' }
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}: Failed to fetch book types`);
    const data = await response.json();
    console.log('Book Types:', JSON.stringify(data, null, 2));
    return data;
  } catch (error) {
    console.error('Error fetching book types:', error);
    alert('Unable to load categories. Please try again later.');
    return [];
  }
}

// Fetch books (Rooms/AllActiveRooms)
async function fetchBooks(typeId = null) {
  try {
    const url = typeId ? `${API_BASE}/Rooms/RoomsDetails?roomTypeId=${typeId}` : `${API_BASE}/Rooms/AllActiveRooms`;
    const response = await fetch(url, {
      headers: { 'Accept': 'application/json' }
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}: Failed to fetch books`);
    const data = await response.json();
    console.log('Books (raw response):', JSON.stringify(data, null, 2));
    return data;
  } catch (error) {
    console.error('Error fetching books:', error);
    alert('Unable to load books. Please try again later.');
    return [];
  }
}

// Fetch book details by ID
async function fetchBookDetails(bookId) {
  try {
    console.log('Fetching book details for bookId:', bookId);
    const books = await fetchBooks();
    const book = books.find(b => b.id === parseInt(bookId));
    if (!book) throw new Error('Book not found');
    console.log('Book Details:', JSON.stringify(book, null, 2));
    return book;
  } catch (error) {
    console.error('Error fetching book details:', error);
    alert('Unable to load book details. Please try again later.');
    return null;
  }
}

// Fetch recommended books
async function fetchRecommendations(clientUserId = null) {
  try {
    const clientUser = JSON.parse(localStorage.getItem('clientUser'));
    // Use provided clientUserId or fallback to localStorage
    const userId = clientUserId || (clientUser ? clientUser.id : null);
    const headers = { 'Accept': 'application/json' };
    if (clientUser && clientUser.token) {
      headers['Authorization'] = `Bearer ${clientUser.token}`;
    }
    const url = userId ? `${API_BASE}/ClientUsers/recommendations?clientUserId=${userId}` : `${API_BASE}/ClientUsers/recommendations`;
    console.log(`Fetching recommendations for clientUserId: ${userId || 'none'}`);
    console.log(`Request URL: ${url}`);

    const response = await fetch(url, { headers });
    if (!response.ok) {
      const text = await response.text();
      console.log('Raw error response:', text);
      throw new Error(`HTTP ${response.status}: Failed to fetch recommendations`);
    }
    const data = await response.json();
    console.log('Recommendations:', JSON.stringify(data, null, 2));
    return data;
  } catch (error) {
    console.error('Error fetching recommendations:', error);
    alert('Unable to load recommendations. Please try again later.');
    return [];
  }
}

// Fetch purchase history
async function fetchPurchaseHistory() {
  try {
    const clientUser = JSON.parse(localStorage.getItem('clientUser'));
    if (!clientUser || !clientUser.token || !clientUser.id) {
      throw new Error('User not authenticated or ID missing');
    }

    const response = await fetch(`${API_BASE}/ClientUsers/purchaseHistory?clientUserId=${clientUser.id}`, {
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${clientUser.token}`
      }
    });
    if (!response.ok) {
      const text = await response.text();
      console.error('Purchase history error response:', text);
      throw new Error(`HTTP ${response.status}: Failed to fetch purchase history`);
    }
    const data = await response.json();
    console.log('Purchase History:', JSON.stringify(data, null, 2));
    return data;
  } catch (error) {
    console.error('Error fetching purchase history:', error);
    alert(`Unable to load purchase history: ${error.message}`);
    return [];
  }
}

// Load purchase history on clientHistory.html
async function loadPurchaseHistory() {
  const clientUser = JSON.parse(localStorage.getItem('clientUser'));
  if (!clientUser) {
    console.log('Attempted to access purchase history without login');
    alert('Please log in to view your purchase history.');
    document.getElementById('loginModal').style.display = 'flex';
    window.location.href = 'index.html';
    return;
  }

  const historyGrid = document.getElementById('historyGrid');
  if (!historyGrid) {
    console.error('historyGrid element not found');
    alert('Error: Page elements not found.');
    return;
  }

  console.log('Verifying historyGrid has book-grid class:', historyGrid.classList.contains('book-grid'));
  if (!historyGrid.classList.contains('book-grid')) {
    console.warn('Adding book-grid class to #historyGrid for proper styling');
    historyGrid.classList.add('book-grid');
  }

  toggleLoading(true);
  try {
    const purchases = await fetchPurchaseHistory();
    console.log(`Fetched ${purchases.length} purchase records`);
    if (purchases.length === 0) {
      console.warn('No purchase history found');
      historyGrid.innerHTML = '<p>No purchase history available.</p>';
      toggleLoading(false);
      return;
    }

    historyGrid.innerHTML = await Promise.all(purchases.map(async purchase => {
      const price = purchase.price != null && !isNaN(purchase.price) ? parseFloat(purchase.price) : 0;
      const purchaseDate = new Date(purchase.purchaseDate).toLocaleDateString();
      console.log(`Rendering purchase: ${purchase.bookName}, PurchaseId: ${purchase.purchaseId}`);
      return `
        <div class="book-card">
          ${await renderImage(purchase.image, purchase.bookName.trim())}
          <h3>${purchase.bookName.trim()}</h3>
          <p>${purchase.roomTypeName.trim()}</p>
          <p>$${price.toFixed(2)} x ${purchase.quantity}</p>
          <p>Purchased on: ${purchaseDate}</p>
        </div>
      `;
    })).then(html => html.join(''));
  } catch (error) {
    console.error('Error in loadPurchaseHistory:', error);
    historyGrid.innerHTML = '<p>Error loading purchase history. Please try again later.</p>';
  } finally {
    toggleLoading(false);
  }

  updateCartCount();
  updateClientUserDisplay();
}

// Load categories on homepage
async function loadCategories() {
  const categoryGrid = document.getElementById('categoryGrid');
  if (!categoryGrid) return;

  const categories = await fetchBookTypes();
  categoryGrid.innerHTML = await Promise.all(categories.map(async category => `
    <div class="category-card">
      ${await renderImage(category.image, category.name.trim())}
      <h3>${category.name.trim()}</h3>
      <a href="books.html?categoryId=${category.id}">View Books</a>
    </div>
  `)).then(html => html.join(''));
}

// Load recommended books
async function loadRecommendedBooks() {
  const bookGrid = document.getElementById('recommendedBooks');
  if (!bookGrid) return;

  toggleLoading(true);

  const clientUser = JSON.parse(localStorage.getItem('clientUser'));
  const books = await fetchRecommendations(clientUser ? clientUser.id : null);
  bookGrid.innerHTML = await Promise.all(books.slice(0, 4).map(async book => {
    const price = book.price != null && !isNaN(book.price) ? parseFloat(book.price) : 0;
    return `
      <div class="book-card">
        ${await renderImage(book.image, book.name.trim())}
        <h3>${book.name.trim()}</h3>
        <p>${book.roomTypeName.trim()}</p>
        <p>$${price.toFixed(2)}</p>
        <button class="cta-button add-to-cart" data-book-id="${book.id}">Add to Cart</button>
      </div>
    `;
  })).then(html => html.join(''));

  attachAddToCartListeners();
  toggleLoading(false);
}

// Load featured books on homepage
async function loadFeaturedBooks() {
  const bookGrid = document.getElementById('featuredBooks');
  if (!bookGrid) return;

  const books = await fetchBooks();
  bookGrid.innerHTML = await Promise.all(books.slice(0, 4).map(async book => {
    const price = book.price != null && !isNaN(book.price) ? parseFloat(book.price) : 0;
    return `
      <div class="book-card">
        ${await renderImage(book.image, book.name.trim())}
        <h3>${book.name.trim()}</h3>
        <p>${book.roomTypeName.trim()}</p>
        <p>$${price.toFixed(2)}</p>
        <button class="cta-button add-to-cart" data-book-id="${book.id}">Add to Cart</button>
      </div>
    `;
  })).then(html => html.join(''));

  attachAddToCartListeners();
  updateCartCount();
}

// Load books on books.html with filter
async function loadBooks() {
  const bookGrid = document.getElementById('bookGrid');
  const categoryFilter = document.getElementById('categoryFilter');
  
  console.log('loadBooks called: Checking for bookGrid and categoryFilter');
  if (!bookGrid || !categoryFilter) {
    console.error('Missing required elements:', {
      bookGrid: !!bookGrid,
      categoryFilter: !!categoryFilter
    });
    alert('Error: Page elements not found. Please check the HTML structure.');
    return;
  }

  console.log('Verifying bookGrid has book-grid class:', bookGrid.classList.contains('book-grid'));
  if (!bookGrid.classList.contains('book-grid')) {
    console.warn('Adding book-grid class to #bookGrid for proper styling');
    bookGrid.classList.add('book-grid');
  }

  console.log('Starting to load books...');
  toggleLoading(true);

  try {
    const urlParams = new URLSearchParams(window.location.search);
    const categoryId = urlParams.get('categoryId');
    console.log(`Category ID from URL: ${categoryId || 'none'}`);

    console.log('Fetching book types...');
    const categories = await fetchBookTypes();
    console.log(`Fetched ${categories.length} categories:`, JSON.stringify(categories, null, 2));
    if (categories.length === 0) {
      console.warn('No categories returned. Category filter may be empty.');
      alert('No categories available. Please try again later.');
      bookGrid.innerHTML = '<p>No categories available. Please try again later.</p>';
      toggleLoading(false);
      return;
    }

    categoryFilter.innerHTML = '<option value="all">All Categories</option>' +
      categories.map(category => `<option value="${category.id}">${category.name.trim()}</option>`).join('');

    if (categoryId) {
      console.log(`Setting categoryFilter to categoryId: ${categoryId}`);
      categoryFilter.value = categoryId;
    }

    console.log('Fetching books...');
    const books = await fetchBooks(categoryId || null);
    console.log(`Fetched ${books.length} books:`, JSON.stringify(books, null, 2));
    if (books.length === 0) {
      console.warn('No books returned. Displaying empty message.');
      bookGrid.innerHTML = '<p>No books available for the selected category.</p>';
      toggleLoading(false);
      return;
    }

    bookGrid.innerHTML = await Promise.all(books.map(async book => {
      const price = book.price != null && !isNaN(book.price) ? parseFloat(book.price) : 0;
      console.log(`Rendering book: ${book.name}, ID: ${book.id}`);
      return `
        <div class="book-card">
          ${await renderImage(book.image, book.name.trim())}
          <h3>${book.name.trim()}</h3>
          <p>${book.roomTypeName.trim()}</p>
          <p>$${price.toFixed(2)}</p>
          <button class="cta-button add-to-cart" data-book-id="${book.id}">Add to Cart</button>
        </div>
      `;
    })).then(html => html.join(''));

    console.log('Books rendered successfully. Attaching event listeners...');
    attachAddToCartListeners();
  } catch (error) {
    console.error('Error in loadBooks:', error);
    alert(`Failed to load books: ${error.message}`);
    bookGrid.innerHTML = '<p>Error loading books. Please try again later.</p>';
  } finally {
    toggleLoading(false);
  }

  categoryFilter.addEventListener('change', async () => {
    console.log('Category filter changed to:', categoryFilter.value);
    toggleLoading(true);
    try {
      const selectedCategory = categoryFilter.value === 'all' ? null : categoryFilter.value;
      console.log(`Fetching books for category: ${selectedCategory || 'all'}`);
      const filteredBooks = await fetchBooks(selectedCategory);
      console.log(`Fetched ${filteredBooks.length} filtered books:`, JSON.stringify(filteredBooks, null, 2));
      bookGrid.innerHTML = filteredBooks.length === 0
        ? '<p>No books available for the selected category.</p>'
        : await Promise.all(filteredBooks.map(async book => {
            const price = book.price != null && !isNaN(book.price) ? parseFloat(book.price) : 0;
            console.log(`Rendering filtered book: ${book.name}, ID: ${book.id}`);
            return `
              <div class="book-card">
                ${await renderImage(book.image, book.name.trim())}
                <h3>${book.name.trim()}</h3>
                <p>${book.roomTypeName.trim()}</p>
                <p>$${price.toFixed(2)}</p>
                <button class="cta-button add-to-cart" data-book-id="${book.id}">Add to Cart</button>
              </div>
            `;
          })).then(html => html.join(''));

      console.log('Filtered books rendered. Attaching event listeners...');
      attachAddToCartListeners();
    } catch (error) {
      console.error('Error in category filter change:', error);
      alert(`Failed to load filtered books: ${error.message}`);
      bookGrid.innerHTML = '<p>Error loading books. Please try again later.</p>';
    } finally {
      toggleLoading(false);
    }
  });

  console.log('Updating cart count...');
  updateCartCount();
}

// Load book details on book-details.html
async function loadBookDetails() {
  const bookId = new URLSearchParams(window.location.search).get('bookId');
  if (!bookId) {
    alert('No book selected!');
    window.location.href = 'books.html';
    return;
  }

  const book = await fetchBookDetails(bookId);
  if (!book) return;

  const categories = await fetchBookTypes();
  const category = categories.find(cat => cat.id === book.typeId);
  const price = book.price != null && !isNaN(book.price) ? parseFloat(book.price) : 0;

  document.getElementById('bookImage').innerHTML = await renderImage(book.image, book.name.trim());
  document.getElementById('bookTitle').textContent = book.name ? book.name.trim() : 'Unknown';
  document.getElementById('bookAuthor').textContent = `Category: ${book.roomTypeName ? book.roomTypeName.trim() : 'Unknown'}`;
  document.getElementById('bookPrice').textContent = `$${price.toFixed(2)}`;
  document.getElementById('bookDescription').textContent = category ? category.description.trim() : 'No description available.';

  const addToCartBtn = document.getElementById('addToCart');
  if (addToCartBtn) {
    addToCartBtn.addEventListener('click', () => {
      console.log('Add to Cart clicked on details page for bookId:', bookId);
      showQuantityModal(book);
    });
  }

  updateCartCount();
  updateClientUserDisplay();
}

// Cart functionality
function addToCart(book, quantity) {
  console.log('Adding to cart:', JSON.stringify(book, null, 2), 'Quantity:', quantity);
  let cart = JSON.parse(localStorage.getItem('cart')) || [];
  const price = book.price != null && !isNaN(book.price) ? parseFloat(book.price) : 0;
  const existingItem = cart.find(item => item.id === book.id);
  if (existingItem) {
    existingItem.quantity += quantity;
    existingItem.price = price;
  } else {
    cart.push({
      id: book.id,
      name: book.name ? book.name.trim() : 'Unknown',
      price: price,
      image: book.image,
      roomTypeName: book.roomTypeName ? book.roomTypeName.trim() : 'Unknown',
      quantity: quantity
    });
  }
  localStorage.setItem('cart', JSON.stringify(cart));
  console.log('Cart updated:', JSON.stringify(cart, null, 2));
  updateCartCount();
}

// Update quantity in cart
function updateQuantity(bookId, newQuantity) {
  console.log('Updating quantity for bookId:', bookId, 'New Quantity:', newQuantity);
  let cart = JSON.parse(localStorage.getItem('cart')) || [];
  const item = cart.find(item => item.id === bookId);
  if (item) {
    if (newQuantity <= 0) {
      cart = cart.filter(item => item.id !== bookId);
    } else {
      item.quantity = newQuantity;
    }
    localStorage.setItem('cart', JSON.stringify(cart));
    loadCart();
  }
}

// Load cart on cart.html
async function loadCart() {
  const clientUser = JSON.parse(localStorage.getItem('clientUser'));
  if (!clientUser) {
    alert('Please log in to view your cart.');
    document.getElementById('loginModal').style.display = 'flex';
    window.location.href = 'index.html';
    return;
  }

  const cartItems = document.getElementById('cartItems');
  const cartTotal = document.getElementById('cartTotal');
  if (!cartItems || !cartTotal) {
    console.error('Cart elements not found');
    return;
  }

  const cart = JSON.parse(localStorage.getItem('cart')) || [];
  console.log('Loading cart:', JSON.stringify(cart, null, 2));
  cartItems.innerHTML = await Promise.all(cart.map(async item => {
    const price = item.price != null && !isNaN(item.price) ? parseFloat(item.price) : 0;
    return `
      <div class="cart-item">
        <img src="${await normalizeImageUrl(item.image)}" alt="${item.name}">
        <div class="cart-item-details">
          <h3>${item.name}</h3>
          <p>${item.roomTypeName}</p>
          <p>$${price.toFixed(2)} each</p>
        </div>
        <div class="cart-item-controls">
          <input type="number" value="${item.quantity}" min="0" data-book-id="${item.id}" class="quantity-input">
          <button class="remove-button" data-book-id="${item.id}">Remove</button>
        </div>
      </div>
    `;
  })).then(html => html.join(''));

  const total = cart.reduce((sum, item) => sum + (item.price != null && !isNaN(item.price) ? parseFloat(item.price) : 0) * item.quantity, 0);
  cartTotal.textContent = `$${total.toFixed(2)}`;

  document.querySelectorAll('.quantity-input').forEach(input => {
    input.addEventListener('change', (e) => {
      const bookId = parseInt(e.target.dataset.bookId);
      const newQuantity = parseInt(e.target.value);
      console.log('Quantity input changed for bookId:', bookId, 'New Quantity:', newQuantity);
      updateQuantity(bookId, newQuantity);
    });
  });

  document.querySelectorAll('.remove-button').forEach(button => {
    button.addEventListener('click', () => {
      const bookId = parseInt(button.dataset.bookId);
      console.log('Remove button clicked for bookId:', bookId);
      updateQuantity(bookId, 0);
    });
  });

  const checkoutBtn = document.getElementById('checkout');
  if (!checkoutBtn) {
    console.error('Checkout button not found');
    return;
  }

  checkoutBtn.addEventListener('click', () => {
    console.log('Checkout button clicked');
    const clientUser = JSON.parse(localStorage.getItem('clientUser'));
    if (!clientUser) {
      alert('Please log in to proceed with checkout.');
      document.getElementById('loginModal').style.display = 'flex';
      return;
    }

    const modal = document.getElementById('checkoutModal');
    if (!modal || cart.length === 0) {
      alert('Your cart is empty!');
      return;
    }
    modal.style.display = 'flex';

    const momoButton = document.getElementById('momoPayment');
    const blockchainButton = document.getElementById('blockchainPayment');
    const paymentForm = document.getElementById('paymentForm');
    const paymentTitle = document.getElementById('paymentTitle');
    const closeButton = document.querySelector('#checkoutModal .close-button');

    if (!momoButton || !blockchainButton || !paymentForm || !paymentTitle) {
      console.error('Payment modal elements missing:', {
        momoButton: !!momoButton,
        blockchainButton: !!blockchainButton,
        paymentForm: !!paymentForm,
        paymentTitle: !!paymentTitle
      });
      alert('Error: Payment interface not properly initialized.');
      return;
    }

    momoButton.onclick = () => {
      console.log('MoMo Payment selected');
      paymentTitle.textContent = 'MoMo Payment';
      paymentForm.style.display = 'block';
      paymentForm.classList.add('momo-form');
      paymentForm.classList.remove('blockchain-form');
      paymentForm.innerHTML = `
        <img src="assets/images/momo-logo.png" alt="MoMo Logo">
        <label for="momoPhone">Phone Number:</label>
        <input type="text" id="momoPhone" placeholder="e.g., +233123456789" value="${clientUser?.phone || ''}" required>
        <p class="error" id="momoPhoneError">Please enter a valid phone number (e.g., +233123456789).</p>
        <label for="momoPin">MoMo PIN:</label>
        <input type="password" id="momoPin" placeholder="Enter 4-digit PIN" maxlength="4" required>
        <p class="error" id="momoPinError">PIN must be 4 digits.</p>
        <button type="submit" class="cta-button">Pay with MoMo</button>
      `;
      paymentForm.onsubmit = async (e) => {
        e.preventDefault();
        const phone = document.getElementById('momoPhone').value;
        const pin = document.getElementById('momoPin').value;
        const phoneRegex = /^\+\d{10,12}$/;
        if (!phoneRegex.test(phone)) {
          document.getElementById('momoPhoneError').style.display = 'block';
          return;
        }
        if (!/^\d{4}$/.test(pin)) {
          document.getElementById('momoPinError').style.display = 'block';
          return;
        }
        console.log('MoMo payment submitted:', { phone, pin });
        try {
          const response = await submitPurchase(cart, 'MoMo', { phone }, clientUser.id);
          if (response.ok) {
            modal.style.display = 'none';
            showPaymentAckModal(`MoMo payment for ${phone} successful!`);
          } else {
            let errorMessage = 'Payment failed';
            try {
              const text = await response.text();
              console.log('Raw response:', text);
              const data = JSON.parse(text);
              errorMessage = data.message || errorMessage;
            } catch (err) {
              console.error('Failed to parse error response:', err);
              errorMessage = `Server error: ${response.status} ${response.statusText}`;
            }
            throw new Error(errorMessage);
          }
        } catch (error) {
          console.error('MoMo payment error:', error);
          alert(`Payment failed: ${error.message}`);
        }
      };
    };

    blockchainButton.onclick = () => {
      console.log('Blockchain Payment selected');
      paymentTitle.textContent = 'Blockchain Payment';
      paymentForm.style.display = 'block';
      paymentForm.classList.add('blockchain-form');
      paymentForm.classList.remove('momo-form');
      paymentForm.innerHTML = `
        <img src="assets/images/blockchain-logo.png" alt="Blockchain Logo">
        <label for="walletAddress">Wallet Address:</label>
        <input type="text" id="walletAddress" placeholder="e.g., 0x1234567890abcdef..." required>
        <p class="error" id="walletAddressError">Please enter a valid wallet address (40-42 characters).</p>
        <label for="cryptoType">Cryptocurrency:</label>
        <select id="cryptoType" required>
          <option value="BTC">Bitcoin (BTC)</option>
          <option value="ETH">Ethereum (ETH)</option>
        </select>
        <label for="walletPin">Wallet PIN:</label>
        <input type="password" id="walletPin" placeholder="Enter wallet PIN" required>
        <p class="error" id="walletPinError">PIN is required.</p>
        <button type="submit" class="cta-button">Pay with Blockchain</button>
      `;
      paymentForm.onsubmit = async (e) => {
        e.preventDefault();
        const wallet = document.getElementById('walletAddress').value;
        const crypto = document.getElementById('cryptoType').value;
        const pin = document.getElementById('walletPin').value;
        if (!/^0x[a-fA-F0-9]{40}$/.test(wallet) && !/^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$/.test(wallet)) {
          document.getElementById('walletAddressError').style.display = 'block';
          return;
        }
        if (!pin) {
          document.getElementById('walletPinError').style.display = 'block';
          return;
        }
        console.log('Blockchain payment submitted:', { wallet, crypto, pin });
        try {
          const response = await submitPurchase(cart, 'Blockchain', { wallet, crypto }, clientUser.id);
          if (response.ok) {
            modal.style.display = 'none';
            showPaymentAckModal(`${crypto} payment to ${wallet} successful!`);
          } else {
            let errorMessage = 'Payment failed';
            try {
              const text = await response.text();
              console.log('Raw response:', text);
              const data = JSON.parse(text);
              errorMessage = data.message || errorMessage;
            } catch (err) {
              console.error('Failed to parse error response:', err);
              errorMessage = `Server error: ${response.status} ${response.statusText}`;
            }
            throw new Error(errorMessage);
          }
        } catch (error) {
          console.error('Blockchain payment error:', error);
          alert(`Payment failed: ${error.message}`);
        }
      };
    };

    closeButton.onclick = () => {
      console.log('Closing checkout modal');
      modal.style.display = 'none';
    };
  });

  updateCartCount();
  updateClientUserDisplay();
}

// Submit purchase to backend
async function submitPurchase(cart, paymentMethod, paymentDetails, clientUserId) {
  const clientUser = JSON.parse(localStorage.getItem('clientUser'));
  if (!clientUser || !clientUser.token || !clientUser.id) {
    throw new Error('User not authenticated or missing ID');
  }

  const purchaseItems = cart.map(item => ({
    bookId: item.id,
    quantity: item.quantity,
    price: item.price
  }));

  const payload = {
    clientUserId: clientUser.id,
    paymentMethod,
    paymentDetails,
    items: purchaseItems
  };

  console.log('Submitting purchase:', JSON.stringify(payload, null, 2));
  const response = await fetch(`${API_BASE}/ClientUsers/purchase`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Authorization': `Bearer ${clientUser.token}`
    },
    body: JSON.stringify(payload)
  });
  console.log('Purchase response status:', response.status, response.statusText);
  return response;
}

// Show payment acknowledgment modal
function showPaymentAckModal(message) {
  const ackModal = document.getElementById('paymentAckModal');
  if (!ackModal) {
    console.error('Payment acknowledgment modal not found');
    alert('Payment successful, but unable to show confirmation.');
    localStorage.removeItem('cart');
    window.location.href = 'index.html';
    return;
  }

  document.getElementById('paymentAckMessage').textContent = message;
  ackModal.style.display = 'flex';

  const okButton = document.getElementById('ackOkButton');
  okButton.onclick = () => {
    console.log('Payment acknowledgment OK clicked');
    localStorage.removeItem('cart');
    ackModal.style.display = 'none';
    window.location.href = 'index.html';
  };

  document.querySelector('#paymentAckModal .close-button').onclick = () => {
    console.log('Closing payment acknowledgment modal');
    localStorage.removeItem('cart');
    ackModal.style.display = 'none';
    window.location.href = 'index.html';
  };
}

// Helper to attach Add to Cart listeners
function attachAddToCartListeners() {
  const buttons = document.querySelectorAll('.add-to-cart');
  console.log('Found add-to-cart buttons:', buttons.length);
  buttons.forEach(button => {
    button.removeEventListener('click', handleAddToCart);
    button.addEventListener('click', handleAddToCart);
  });
}

function handleAddToCart(e) {
  const clientUser = JSON.parse(localStorage.getItem('clientUser'));
  if (!clientUser) {
    console.log('Add to Cart attempted without login');
    alert('Please log in to add items to your cart.');
    document.getElementById('loginModal').style.display = 'flex';
    return;
  }

  const bookId = e.target.dataset.bookId;
  console.log('Add to Cart clicked for bookId:', bookId);
  fetchBookDetails(bookId).then(book => {
    if (book) showQuantityModal(book);
  });
}

// Initialize page based on current page
function initializePage() {
  const loginLink = document.getElementById('loginLink');
  const signupLink = document.getElementById('signupLink');
  const logoutLink = document.getElementById('logoutLink');
  const loginForm = document.getElementById('loginForm');
  const signupForm = document.getElementById('signupForm');

  if (loginLink) {
    loginLink.addEventListener('click', (e) => {
      e.preventDefault();
      console.log('Opening login modal');
      document.getElementById('loginModal').style.display = 'flex';
    });
  }

  if (signupLink) {
    signupLink.addEventListener('click', (e) => {
      e.preventDefault();
      console.log('Opening signup modal');
      document.getElementById('signupModal').style.display = 'flex';
    });
  }

  if (logoutLink) {
    logoutLink.addEventListener('click', (e) => {
      e.preventDefault();
      handleLogout();
    });
  }

  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }

  if (signupForm) {
    signupForm.addEventListener('submit', handleSignup);
  }

  document.querySelectorAll('.modal .close-button').forEach(button => {
    button.addEventListener('click', () => {
      console.log('Closing modal');
      button.closest('.modal').style.display = 'none';
    });
  });

  if (document.getElementById('categoryGrid')) {
    loadCategories();
    loadFeaturedBooks();
    loadRecommendedBooks();
  } else if (document.getElementById('bookGrid')) {
    loadBooks();
  } else if (document.getElementById('bookDetails')) {
    loadBookDetails();
  } else if (document.getElementById('cartItems')) {
    loadCart();
  } else if (document.getElementById('historyGrid')) {
    loadPurchaseHistory(); // Load purchase history for clientHistory.html
  } else if (document.getElementById('recommendedBooks') && window.location.pathname.includes('recommendations.html')) {
    loadRecommendedBooks();
  }

  updateClientUserDisplay();
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', initializePage);