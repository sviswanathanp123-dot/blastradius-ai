import React, { useEffect, useState } from 'react';
import { view } from '@forge/bridge';

function App() {
  const [ctx, setCtx] = useState(null);
  useEffect(() => {
    view.getContext().then(setCtx);
  }, []);
  if (!ctx) return <div>Loading...</div>;
  return <div>BlastRadius works! Issue: {ctx.extension.issue.key}</div>;
}

export default App;