export function createPipeline(leadTime, initialValue = 0) {
  return Array.from({ length: leadTime }, () => initialValue);
}

export function advancePipeline(pipeline, newlyAddedValue = 0) {
  if (!Array.isArray(pipeline) || pipeline.length === 0) {
    throw new Error("Pipeline must contain at least one slot");
  }

  const [arrived, ...remaining] = pipeline;
  return {
    arrived,
    nextPipeline: [...remaining, newlyAddedValue],
  };
}

export function enqueuePipeline(pipeline, value) {
  if (!Array.isArray(pipeline) || pipeline.length === 0) {
    throw new Error("Pipeline must contain at least one slot");
  }

  const nextPipeline = [...pipeline];
  nextPipeline[nextPipeline.length - 1] += value;
  return nextPipeline;
}
