const gallery = document.getElementById("gallery");
const addForm = document.getElementById("addForm");
const editModal = document.getElementById("editModal");
const editForm = document.getElementById("editForm");
const closeModal = document.getElementById("closeModal");

const API_BASE = "http://127.0.0.1:8000/api";

const showMessage = (message, type = 'error') => {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert ${type}`;
    alertDiv.textContent = message;
    document.body.prepend(alertDiv);
    setTimeout(() => alertDiv.remove(), 5000);
};

const checkServerHealth = async () => {
    try {
        const response = await fetch(`${API_BASE}/health`);
        const data = await response.json();
        console.log('Server health:', data);
        
        if (data.database === 'connected') {
            showMessage('Сервер та база даних працюють нормально!', 'success');
            return true;
        } else {
            showMessage('Проблема з базою даних: ' + data.error, 'error');
            return false;
        }
    } catch (error) {
        console.error('Health check failed:', error);
        showMessage('Сервер не відповідає!', 'error');
        return false;
    }
};

const fetchImages = async () => {
  try {
    const res = await fetch(`${API_BASE}/images`);
    if (!res.ok) {
      throw new Error(`HTTP error! status: ${res.status}`);
    }
    const data = await res.json();
    renderGallery(data);
  } catch (error) {
    console.error("Error fetching images:", error);
    showMessage('Помилка завантаження зображень: ' + error.message);
  }
};

const renderGallery = (images) => {
  gallery.innerHTML = "";
  
  if (images.length === 0) {
    gallery.innerHTML = '<p class="no-images">Немає зображень</p>';
    return;
  }
  
  images.forEach((img) => {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <img src="http://127.0.0.1:8000${img.imagePath}" alt="${img.filename}" onerror="this.src='/front/default.jpg'">
      <div class="info">
        <h3>${img.filename}</h3>
        <p><strong>Автор:</strong> ${img.author}</p>
        <p><strong>Дата:</strong> ${new Date(img.uploadDate).toLocaleString('uk-UA')}</p>
      </div>
      <div class="actions">
        <button class="edit" onclick="openEdit('${img.id}', '${img.author}', '${img.filename}')">Редагувати</button>
        <button class="delete" onclick="deleteImage('${img.id}')">Видалити</button>
      </div>
    `;
    gallery.appendChild(card);
  });
};

addForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    const formData = new FormData(addForm);
    const response = await fetch(`${API_BASE}/images`, { 
      method: "POST", 
      body: formData 
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || 'Помилка додавання зображення');
    }
    
    addForm.reset();
    showMessage('Зображення успішно додано!', 'success');
    fetchImages();
  } catch (error) {
    console.error("Error adding image:", error);
    showMessage('Помилка додавання зображення: ' + error.message);
  }
});

const deleteImage = async (id) => {
  if (!confirm("Видалити зображення?")) return;
  try {
    const response = await fetch(`${API_BASE}/images/${id}`, { method: "DELETE" });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || 'Помилка видалення');
    }
    
    showMessage('Зображення успішно видалено!', 'success');
    fetchImages();
  } catch (error) {
    console.error("Error deleting image:", error);
    showMessage('Помилка видалення: ' + error.message);
  }
};

const openEdit = (id, author, filename) => {
  editForm.querySelector('input[name="id"]').value = id;
  editForm.querySelector('input[name="author"]').value = author;
  editForm.querySelector('input[name="filename"]').value = filename;
  editModal.classList.remove("hidden");
};

editForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    const id = editForm.querySelector('input[name="id"]').value;
    const formData = new FormData(editForm);
    const response = await fetch(`${API_BASE}/images/${id}`, { 
      method: "PUT", 
      body: formData 
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || 'Помилка оновлення');
    }
    
    editModal.classList.add("hidden");
    showMessage('Зображення успішно оновлено!', 'success');
    fetchImages();
  } catch (error) {
    console.error("Error updating image:", error);
    showMessage('Помилка оновлення: ' + error.message);
  }
});

closeModal.addEventListener("click", () => editModal.classList.add("hidden"));

const style = document.createElement('style');
style.textContent = `
  .alert {
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 15px 20px;
    border-radius: 5px;
    color: white;
    z-index: 1000;
    max-width: 300px;
  }
  .alert.error { background: #f44336; }
  .alert.success { background: #4CAF50; }
  .no-images {
    text-align: center;
    padding: 40px;
    color: #666;
    font-size: 18px;
  }
`;
document.head.appendChild(style);

checkServerHealth().then(healthy => {
    if (healthy) {
        fetchImages();
    }
});