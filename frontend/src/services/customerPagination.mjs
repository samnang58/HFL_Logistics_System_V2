export function customerPageParams({ search = '', group = 'All Groups', status = 'All Status', salesOwner = 'All Sales', page = 1 } = {}) {
  return {
    paginate: 1,
    per_page: 50,
    page,
    search: search.trim(),
    customer_group: group === 'All Groups' ? undefined : group,
    status: status === 'All Status' ? undefined : status,
    sales_owner_id: salesOwner === 'All Sales' ? undefined : salesOwner,
  };
}

export function parseCustomerPage(response) {
  const page = response?.data;
  const validCount = (value) => Number.isSafeInteger(value) && value >= 0;
  if (!page || !Array.isArray(page.data) || page.data.length > 50
      || !validCount(page.total) || !Number.isSafeInteger(page.last_page) || page.last_page < 1
      || !page.stats || !['total', 'active', 'inactive', 'companies'].every((key) => validCount(page.stats[key]))
      || !Array.isArray(page.groups) || !page.groups.every((group) => typeof group === 'string')) {
    throw new Error('Invalid customer pagination response. Please refresh or contact an administrator.');
  }
  return page;
}
