export default eventHandler(async () => {
  const orphans = await detectOrphanContainers();
  return { orphans };
});
