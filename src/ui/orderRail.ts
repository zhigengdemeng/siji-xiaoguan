import { tableName } from '../config/restaurantLayout';
import { orders, dish, readyToPay } from '../core/business';
import { getState, type ServiceOrder } from '../core/state';
import { foodIcon } from './businessCatalog';
import './orderRail.css';

export function ticketStatus(o:ServiceOrder) {
  if(o.step==='ordered') return '待做';
  if(o.step==='served') return readyToPay(o)?'待收款':'用餐中';
  if(!o.pass) return '手中';
  const side=o.pass==='pass_left'?'左台':'右台';
  return getState().business.staff.includes('aman')?side+' · 阿满':side+'待取';
}

export function tickets() {
  const active=getState().business.order;
  return orders().map(o=>{
    const food=dish(o);
    if(!food) return '';
    const label=tableName(o.table);
    const status=ticketStatus(o);
    return `<button type="button" data-action="order:${o.table}" aria-pressed="${active===o}" title="${label} · ${food.name} · ${status}">
      ${foodIcon(food.id)}<span><b>${label.replace('单人','')}</b><small>${status}</small></span></button>`;
  }).join('');
}
