// Gamma and beta draws split a binomial count at the median order statistic.
function gamma(shape,random){
  const d=shape-1/3,c=1/Math.sqrt(9*d);
  for(;;){
    const x=Math.sqrt(-2*Math.log(1-random()))*Math.cos(2*Math.PI*random());
    const root=1+c*x;
    if(root<=0)continue;
    const v=root**3,u=random();
    if(u<1-.0331*x**4||Math.log(u)<x*x/2+d*(1-v+Math.log(v)))return d*v;
  }
}
export function binomial(n,p,random){
  if(!n||p<=0)return 0;
  if(p>=1)return n;
  if(p>.5)return n-binomial(n,1-p,random);
  if(n*p<16){
    const logMiss=Math.log1p(-p);
    let position=0,hits=0;
    while((position+=1+Math.floor(Math.log1p(-random())/logMiss))<=n)hits++;
    return hits;
  }
  const middle=Math.floor(n/2),a=gamma(middle+1,random),b=gamma(n-middle,random),split=a/(a+b);
  return p<split?binomial(middle,p/split,random):middle+1+binomial(n-middle-1,(p-split)/(1-split),random);
}
// A multinomial sample adds exactly n votes without allocating an object per voter.
export function sampleCounts(n,weights,random){
  let remainingWeight=weights.reduce((sum,w)=>sum+w,0),remaining=n;
  const last=weights.findLastIndex(w=>w>0);
  return weights.map((w,i)=>{
    if(!w||!remaining)return 0;
    const votes=i===last?remaining:binomial(remaining,w/remainingWeight,random);
    remaining-=votes;remainingWeight-=w;return votes;
  });
}
export function mixCounts(n,percentages,random){
  const offset=random();let cumulative=0,previous=0;
  return percentages.map((p,i)=>{
    cumulative+=p;
    const end=cumulative===100||i===percentages.length-1?n:Math.min(n,Math.floor(n*(cumulative/100)+offset));
    const count=end-previous;previous=end;return count;
  });
}
// Recursively apportion a prefix. Each category grows monotonically as the count advances.
export function countedPrefix(totals,done){
  const sums=[0];for(const n of totals)sums.push(sums.at(-1)+n);
  if(done>=sums.at(-1))return totals;
  const result=totals.map(()=>0);
  function assign(from,to,count){
    if(!count)return;
    if(to-from===1){result[from]=count;return}
    const mid=Math.floor((from+to)/2),left=sums[mid]-sums[from],total=sums[to]-sums[from];
    const first=Math.min(left,Math.max(count-(total-left),Math.floor(count*(left/total))));
    assign(from,mid,first);assign(mid,to,count-first);
  }
  if(totals.length)assign(0,totals.length,done);
  return result;
}
