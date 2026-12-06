export function calculateIncrementalAverage(previousAverage, previousCount, newRatings) {
  const count = Number(previousCount) || 0;
  const values = newRatings.map(Number);
  const totalCount = count + values.length;
  const previousTotal = count > 0 ? Number(previousAverage || 0) * count : 0;
  const average = totalCount
    ? Math.round(((previousTotal + values.reduce((sum, value) => sum + value, 0)) / totalCount) * 100) / 100
    : 0;
  return { average, count: totalCount };
}
