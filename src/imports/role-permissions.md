now we need to create seven different role view (sales manager, service manager, branch director, supervisor (куратор), assistant director, department director, CEO). 

## Role Permission Matrix

### 1. Sales Manager (Менеджер по продажам)
- **Scope**: Only his own data (his contracts, clients, leads, tasks) hidden responsible filter grouping sorting
- **Contracts/Clients/Leads**: View only his own; NO import/export; NO change button; allowed add comments; set task result 
- **Tasks**: Sees his own tasks;  "responsible" column is hidden not editable forbidden to reassign;NO change button; allowed add comments; set task result 
- **Contragents**: "responsible" column is hidden not editable forbidden to reassign 
- **Any change to tasks not assigned to him**: forbidden
- **Dictionaries**: Read-only, no editing
- **Analytics page**: Hidden
- **Dashboard/Panel**: set as it is now

---

### 2. Service Manager (Менеджер по сервису)
- **Scope**: Only his own data (his contracts, clients, leads, tasks) hidden responsible filter grouping sorting
- **Contracts/Clients/Leads**: View only his own; NO import/export; NO change button; allowed add comments; set task result 
- **Tasks**: Sees his own tasks; responsible" column is hidden not editable forbidden to reassign;NO change button; allowed add comments; set task result 
- **Contragents**: "responsible" column is hidden not editable forbidden to reassign 
- **Any change to tasks not assigned to him**: forbidden
- **Dictionaries**: Read-only, no editing
- **Analytics page**: Hidden
- **Dashboard/Panel**: attachment 1 (Service Manager)

---

### 3. Branch Director (Директор филиала)
- **Scope**: His branch only — contracts, clients, tasks, leads
- **Contracts/Clients/Leads**: Full view within branch;  import/export allowed; change button; allowed add comments; set task result; allowed to reassign
- **Tasks**: Sees branch tasks; editable "responsible" column — can reassign within his branch
- **Contragents**: Editable "responsible" column within branch
- **Changes outside his tasks**: requires verification
- **Dictionaries**: NRead-only, no editing
- **Analytics**: Visible
- **Dashboard/Panel**: attachment 2

---

### 4. Supervisor / Куратор
- **Scope**: His region only — contracts, clients, tasks, leads
- **Contracts/Clients/Leads**: View within region; NO import/export;NO change button; allowed add comments; set task result
- **Tasks**: Editable "responsible" column — can reassign within his dep only (SM & CM).  Add sorting button "View my only"
- **Contragents**: Editable "responsible" column within his dep
- **Changes outside his tasks**: requires verification
- **Dictionaries**: No editing
- **Analytics**: Hidden
- **Dashboard/Panel**: attachment 3
---

### 5. Assistant Director (Заместитель директора)
- **Scope**: His region — contracts, clients, tasks, leads
- **Contracts/Clients/Leads**: Full view +   import/export allowed; change button; allowed add comments; set task result; allowed to reassign 
- **Tasks**: Editable "responsible" column — can reassign **anywhere within his department**
- **Contragents**: Editable "responsible" column — full region scope
- **Dictionaries**: ✅ Can edit
- **Analytics**: Visible
- **Dashboard/Panel**: attachment 4

---

### 6. Department Director (Директор отдела)
- **Scope**: His entire department — all contracts, all docs
- **Contracts/Clients/Leads**: Full view + **import/export allowed**
- **Tasks**: Editable "responsible" column — **full department scope**
- **Contragents**: Editable "responsible" column — full department scope
- **Dictionaries**: ✅ Can edit
- **Analytics**: Full department analytics visible
- **Dashboard/Panel**: attachment 5

---

### 7. CEO (Генеральный директор)
- **Scope**: **Full access — all departments, all regions**
- **Contracts/Clients/Leads**: All data + **import/export allowed**
- **Tasks**: Editable "responsible" column — **company-wide, no restrictions**
- **Contragents**: Editable "responsible" column — everywhere
- **Dictionaries**: ✅ Can edit
- **Analytics**: Full company analytics
- **Dashboard/Panel**: attachment 6


