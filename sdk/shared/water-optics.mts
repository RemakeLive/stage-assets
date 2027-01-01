// SPDX-License-Identifier: MIT
// Linear RGB. Ranges are positive, in metres along the camera's view axis.
// Both renderers reconstruct depth from a conventional perspective projection.
export const waterOptics = `
float viewRange(float depth,vec2 planes){
  return planes.x*planes.y/(planes.y-depth*(planes.y-planes.x));
}
float waterFresnel(float nv){
  return .021+.94*pow(1.-clamp(nv,.0,1.),5.);
}
vec3 transmission(vec3 extinction,float path){
  return exp(-extinction*max(.0,path));
}
// Reject distorted lookups that cross a bank or a foreground silhouette.
vec2 refractedUV(sampler2D depthMap,vec2 planes,vec2 uv,vec2 bend,float surface,
                 float path,float tolerance,out float optical){
  vec2 through=clamp(uv+bend,.001,.999);
  optical=viewRange(texture2D(depthMap,through).x,planes)-surface;
  if(optical<=.0||abs(optical-path)>max(tolerance,.4*path)){
    optical=path;
    return uv;
  }
  return through;
}
vec3 reflectedLight(sampler2D mirrorMap,vec2 uv,vec2 distortion){
  vec2 mirror=vec2(uv.x,1.-uv.y)+distortion;
  return texture2D(mirrorMap,clamp(mirror,.001,.999)).rgb;
}
`
