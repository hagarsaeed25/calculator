(function(){
      const expressionEl = document.getElementById('expression');
      const resultEl = document.getElementById('result');
      const historyEl = document.getElementById('history');
      const historyToggle = document.getElementById('historyToggle');

      let expr = '';
      let history = [];

      function updateScreen(){
        expressionEl.textContent = expr || '0';
        try{
          const safe = exprToEval(expr);
          if(safe.trim() === '') { resultEl.textContent = '0'; return }
          const val = evaluateSafe(safe);
          resultEl.textContent = (val === undefined || Number.isNaN(val)) ? 'خطأ' : formatNumber(val);
        }catch(e){ resultEl.textContent = 'خطأ' }
      }

      function exprToEval(s){
        // replace Arabic comma with dot and × ÷ signs already stored as * /
        return s.replace(/,/g, '.').replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-');
      }

      function formatNumber(n){
        // avoid scientific notation for reasonably sized numbers
        if(!isFinite(n)) return 'خطأ';
        if(Math.abs(n) < 1e12){
          return String(n).replace(/\./,',');
        }
        return n.toPrecision(10);
      }

      function evaluateSafe(code){
        // Disallow letters and unsafe tokens
        if(/[a-zA-Z\^{};]/.test(code)) throw new Error('unsafe');
        // create function to evaluate
        // eslint-disable-next-line no-new-func
        return Function('return (' + code + ')')();
      }

      function append(value){
        // basic guard: don't allow two operators in a row (except - after operator for negative)
        const last = expr.slice(-1);
        const operators = ['+','-','*','/'];
        if(operators.includes(value)){
          if(expr === '' && value !== '-') return; // can't start with +*/
          if(operators.includes(last)){
            // replace last operator with new one
            expr = expr.slice(0,-1) + value; updateScreen(); return;
          }
        }
        expr += value; updateScreen();
      }

      function percent(){
        try{
          const code = exprToEval(expr);
          const val = evaluateSafe(code);
          if(isFinite(val)){
            expr = String(val/100).replace('.',',');
            updateScreen();
          }
        }catch(e){ resultEl.textContent='خطأ' }
      }

      function back(){ expr = expr.slice(0,-1); updateScreen(); }
      function clearAll(){ expr=''; updateScreen(); }

      function toggleParen(){
        // insert '(' or ')' depending on balance
        const open = (expr.match(/\(/g)||[]).length;
        const close = (expr.match(/\)/g)||[]).length;
        if(open === close) expr += '('; else expr += ')';
        updateScreen();
      }

      function doEquals(){
        try{
          const code = exprToEval(expr);
          const val = evaluateSafe(code);
          if(!isFinite(val)) throw new Error('not-finite');
          history.unshift({e: expr, r: String(val)});
          if(history.length>20) history.pop();
          renderHistory();
          expr = String(val).replace('.',',');
          updateScreen();
        }catch(e){ resultEl.textContent='خطأ' }
      }

      function renderHistory(){
        if(history.length===0){ historyEl.innerHTML = '<div style="opacity:.6">لا يوجد سجلات بعد</div>'; return }
        historyEl.innerHTML = history.map(h => `<div style="padding:6px 4px;border-bottom:1px solid rgba(255,255,255,0.02);display:flex;justify-content:space-between"><div style="color:var(--muted)">${escapeHtml(h.e)}</div><div style="font-weight:700">${escapeHtml(h.r)}</div></div>`).join('');
      }

      function escapeHtml(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

      // click handling
      document.querySelectorAll('button.calc-btn').forEach(btn =>{
        btn.addEventListener('click', ()=>{
          const v = btn.dataset.value;
          const a = btn.dataset.action;
          if(a === 'clear') clearAll();
          else if(a === 'back') back();
          else if(a === 'equals') doEquals();
          else if(a === 'paren') toggleParen();
          else if(v === '%') percent();
          else if(v) append(v);
        });
      });

      // keyboard support
      window.addEventListener('keydown', (e)=>{
        if(e.key === 'Enter') { e.preventDefault(); doEquals(); return }
        if(e.key === 'Backspace') { back(); return }
        if(e.key === 'Escape') { clearAll(); return }
        const map = {
          '/':'/', '*':'*','-':'-','+':'+',
          '.':',', ',':',', '%':'%','(':'(',')':')'
        };
        if(map[e.key]){ append(map[e.key]); return }
        if(/^[0-9]$/.test(e.key)) append(e.key);
      });

      historyToggle.addEventListener('click', ()=>{
        const expanded = historyToggle.getAttribute('aria-expanded') === 'true';
        historyToggle.setAttribute('aria-expanded', String(!expanded));
        if(historyEl.hasAttribute('hidden')){ historyEl.removeAttribute('hidden'); historyToggle.textContent='إخفاء السجل' }
        else{ historyEl.setAttribute('hidden',''); historyToggle.textContent='سجل الحسابات' }
      });

      // initial
      updateScreen(); renderHistory();
        })();
        