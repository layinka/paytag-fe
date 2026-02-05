/**
 * Get Bootstrap badge class for payment status
 */
export function getStatusBadgeClass(status: string): string {
  const statusMap: Record<string, string> = {
    'processed': 'bg-success',
    'detected': 'bg-info',
    'completed': 'bg-success',
    'pending': 'bg-warning',
    'failed': 'bg-danger'
  };
  return `badge ${statusMap[status] || 'bg-secondary'}`;
}
