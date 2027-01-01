const table=Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;return n>>>0})
const crc=(b:Uint8Array)=>{let n=0xffffffff;for(const x of b)n=table[(n^x)&255]^(n>>>8);return (n^0xffffffff)>>>0}
export function chunk(type:string,data:Uint8Array){const name=Buffer.from(type),h=Buffer.alloc(8),c=Buffer.alloc(4);h.writeUInt32BE(data.length);name.copy(h,4);c.writeUInt32BE(crc(Buffer.concat([name,data])));return Buffer.concat([h,data,c])}
