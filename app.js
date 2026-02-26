import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {
  getDatabase,
  ref,
  push,
  onValue,
  update,
  remove
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js";

// Firebase 연결 설정
const firebaseConfig = {
  apiKey: 'AIzaSyCesMnh1QUHLswwtKZj3mmiZ4onO_a9vz8',
  authDomain: 'kirium4u-todo-backend.firebaseapp.com',
  projectId: 'kirium4u-todo-backend',
  storageBucket: 'kirium4u-todo-backend.firebasestorage.app',
  messagingSenderId: '195348686801',
  appId: '1:195348686801:web:ba219270ac8efb0493a2f0',
  databaseURL: 'https://kirium4u-todo-backend-default-rtdb.firebaseio.com/'
};

// Firebase 초기화
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const todosRef = ref(db, 'todos');

(function () {
  'use strict';

  const todoInput = document.getElementById('todoInput');
  const addBtn = document.getElementById('addBtn');
  const todoList = document.getElementById('todoList');
  const todoCount = document.getElementById('todoCount');
  const emptyMessage = document.getElementById('emptyMessage');
  const filterBtns = document.querySelectorAll('.filter-btn');

  let todos = [];
  let currentFilter = 'all';

  // 항목별 DB ref (id = Firebase key)
  function todoRef(id) {
    return ref(db, 'todos/' + id);
  }

  // Firebase에서 할일 목록 실시간 동기화
  onValue(todosRef, function (snapshot) {
    const data = snapshot.val();
    todos = [];
    if (data) {
      Object.keys(data).forEach(function (key) {
        todos.push({
          id: key,
          text: data[key].text || '',
          done: data[key].done === true
        });
      });
    }
    renderTodos();
  }, function (err) {
    alert('Firebase 연결 실패: ' + (err.message || '데이터를 불러올 수 없습니다.'));
  });

  function renderTodos() {
    const filtered = todos.filter(function (todo) {
      if (currentFilter === 'active') return !todo.done;
      if (currentFilter === 'done') return todo.done;
      return true;
    });

    todoList.innerHTML = '';

    filtered.forEach(function (todo) {
      const li = document.createElement('li');
      li.className = 'todo-item' + (todo.done ? ' done' : '');
      li.dataset.id = todo.id;

      li.innerHTML =
        '<input type="checkbox" class="todo-checkbox" ' + (todo.done ? 'checked' : '') + '>' +
        '<span class="todo-text">' + escapeHtml(todo.text) + '</span>' +
        '<input type="text" class="edit-input" value="' + escapeHtml(todo.text) + '" maxlength="100">' +
        '<div class="todo-actions">' +
        '<button type="button" class="edit-btn">수정</button>' +
        '<button type="button" class="delete-btn">삭제</button>' +
        '</div>';

      const checkbox = li.querySelector('.todo-checkbox');
      const textSpan = li.querySelector('.todo-text');
      const editInput = li.querySelector('.edit-input');
      const editBtn = li.querySelector('.edit-btn');
      const deleteBtn = li.querySelector('.delete-btn');

      // 완료 체크: DB의 done 필드 update
      checkbox.addEventListener('change', function () {
        update(todoRef(todo.id), { done: checkbox.checked }).catch(function (err) {
          showError(err.message || '완료 상태 저장에 실패했습니다.');
        });
      });

      editBtn.addEventListener('click', function () {
        const isEditing = li.classList.contains('editing');
        if (isEditing) {
          const newText = editInput.value.trim();
          if (newText) {
            // 수정: DB의 text 필드 update
            update(todoRef(todo.id), { text: newText }).catch(function (err) {
              showError(err.message || '수정 저장에 실패했습니다.');
            });
          }
          li.classList.remove('editing');
          editBtn.textContent = '수정';
        } else {
          li.classList.add('editing');
          editInput.value = todo.text;
          editInput.focus();
          editBtn.textContent = '저장';
        }
      });

      editInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          editBtn.click();
        }
        if (e.key === 'Escape') {
          editInput.value = todo.text;
          li.classList.remove('editing');
          editBtn.textContent = '수정';
        }
      });

      // 삭제: UI 제거 + DB에서 remove
      deleteBtn.addEventListener('click', function () {
        remove(todoRef(todo.id)).catch(function (err) {
          showError(err.message || '삭제에 실패했습니다.');
        });
      });

      todoList.appendChild(li);
    });

    updateCount();
    emptyMessage.classList.toggle('hidden', filtered.length > 0);
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function updateCount() {
    const active = todos.filter(function (t) { return !t.done; }).length;
    const total = todos.length;
    todoCount.textContent = total === 0 ? '0개의 할일' : '진행중 ' + active + '개 / 전체 ' + total + '개';
  }

  function showError(message) {
    alert('오류: ' + message);
  }

  function addTodo() {
    const text = todoInput.value.trim();
    if (!text) return;

    addBtn.disabled = true;

    push(todosRef, {
      text: text,
      done: false
    })
      .then(function () {
        todoInput.value = '';
        todoInput.focus();
      })
      .catch(function (err) {
        showError(err.message || '할일 추가에 실패했습니다.');
      })
      .finally(function () {
        addBtn.disabled = false;
      });
  }

  addBtn.addEventListener('click', addTodo);

  todoInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') addTodo();
  });

  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      filterBtns.forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      renderTodos();
    });
  });

  renderTodos();
})();
