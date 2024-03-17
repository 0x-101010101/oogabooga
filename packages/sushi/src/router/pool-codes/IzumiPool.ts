import { MultiRoute, RouteLeg, IzumiPool } from '../../tines/index.js'
import { HEXer } from '../HEXer.js'
import { LiquidityProviders } from '../liquidity-providers/index.js'
import { PoolCode } from './PoolCode.js'



export class IzumiPoolCode extends PoolCode {
 // currentPoint: number
  constructor(
    pool: IzumiPool,
    liquidityProvider: LiquidityProviders,
    providerName: string,
  ) {
    super(pool, liquidityProvider, `${providerName} ${(pool?.fee || 0) * 100}%`)
    
     //this.currentPoint = pool.nearestTick
    
    
  }

  override getStartPoint(): string {
    return PoolCode.RouteProcessorAddress
  }

  // eslint-disable-next-line unused-imports/no-unused-vars, no-unused-vars, @typescript-eslint/no-unused-vars
  getSwapCodeForRouteProcessor(): string {
    return 'unsupported'
  }

 

  override getSwapCodeForRouteProcessor2(
    leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    // let edgepoint
    // if(leg.tokenFrom.address === this.pool.token0.address){
    //   edgepoint = this.currentPoint - 1500
    // } else {
    //   edgepoint = this.currentPoint + 1500
    // }
   
    const code = new HEXer()
      .uint8(6) // 
      .address(this.pool.address)
      //bool value is X2Y (True) ---- Y2X(False)
      .bool(leg.tokenFrom.address === this.pool.token0.address)
      .address(to)
     // .int24(edgepoint)
      .toString()
    return code
  }
}
