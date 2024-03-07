'use client'

import HoneyIcon from '@/assets/icons/honey.svg'
import OIcon from '@/assets/icons/m.svg'
import MIcon from '@/assets/icons/o.svg'
import WberraIcon from '@/assets/icons/wbera.svg'
import Image from 'next/image'
import styles from './Router.module.scss'

export function Router() {
  // const url = 'https://router-dev.up.railway.app/swap/v4/80085?tokenIn=0x1E7a2161fBFcBb4d8ed9CF9B2Aef8873fB83Dd4E&tokenOut=0x7EeCA4205fF31f947EdBd49195a7A88E6A91161B&amount=1000000000000000000000&preferSushi=false'
  // const {} = props
  return (
    <div className={styles.root}>
      <div className={styles.route}>
        <div className={styles.dots}>
          {[...Array(35)].map((_, dotIndex) => (
            // eslint-disable-next-line react/no-array-index-key
            <div className={styles.dot} key={dotIndex} />
          ))}
        </div>
        <div className={styles.left}>

          <div className={styles.imageContainer}>
            <Image src={HoneyIcon} alt="honey" width={24} height={24} />
          </div>
          <div className={styles.link}>
            <div className={styles.name}>Kodiak&nbsp;(100%)</div>
          </div>
        </div>

        <div className={styles.link}>
          <div className={styles.image}>
            <Image
              className={styles.imageFirst}
              src={MIcon}
              alt="m"
              width={24}
              height={24}
            />
            <Image
              className={styles.imageSecond}
              src={OIcon}
              alt="o"
              width={24}
              height={24}
            />
          </div>
          <div>0.3%</div>
        </div>
        <div className={styles.link}>
          <div className={styles.image}>
            <Image
              className={styles.imageFirst}
              src={OIcon}
              alt="o"
              width={24}
              height={24}
            />
            <Image
              className={styles.imageSecond}
              src={WberraIcon}
              alt="w"
              width={24}
              height={24}
            />
          </div>
          <div>0.01%</div>
        </div>
        <div className={styles.imageContainer}>
          <Image src={WberraIcon} alt="w" width={24} height={24} />
        </div>
      </div>

      {/* <div className={styles.route}> */}
      {/*  <div className={styles.dots}> */}
      {/*    {[...Array(35)].map((_, dotIndex) => ( */}
      {/*      // eslint-disable-next-line react/no-array-index-key */}
      {/*      <div className={styles.dot} key={dotIndex} /> */}
      {/*    ))} */}
      {/*  </div> */}

      {/*  <div className={styles.left}> */}
      {/*    <div className={styles.imageContainer}> */}
      {/*      <Image src={HoneyIcon} alt="honey" width={24} height={24} /> */}
      {/*    </div> */}

      {/*    <div className={styles.link}> */}
      {/*      <div className={styles.name}>BEX&nbsp;(10%)</div> */}
      {/*    </div> */}
      {/*  </div> */}

      {/*  <div className={styles.link}> */}
      {/*    <div className={styles.image}> */}
      {/*      <Image */}
      {/*        className={styles.imageFirst} */}
      {/*        src={MIcon} */}
      {/*        alt="m" */}
      {/*        width={24} */}
      {/*        height={24} */}
      {/*      /> */}
      {/*      <Image */}
      {/*        className={styles.imageSecond} */}
      {/*        src={OIcon} */}
      {/*        alt="o" */}
      {/*        width={24} */}
      {/*        height={24} */}
      {/*      /> */}
      {/*    </div> */}
      {/*    <div>0.3%</div> */}
      {/*  </div> */}

      {/*  <div className={styles.link}> */}
      {/*    <div className={styles.image}> */}
      {/*      <Image */}
      {/*        className={styles.imageFirst} */}
      {/*        src={OIcon} */}
      {/*        alt="o" */}
      {/*        width={24} */}
      {/*        height={24} */}
      {/*      /> */}
      {/*      <Image */}
      {/*        className={styles.imageSecond} */}
      {/*        src={WberraIcon} */}
      {/*        alt="w" */}
      {/*        width={24} */}
      {/*        height={24} */}
      {/*      /> */}
      {/*    </div> */}
      {/*    <div>0.01%</div> */}
      {/*  </div> */}
      {/*  <div className={styles.imageContainer}> */}
      {/*    <Image src={WberraIcon} alt="w" width={24} height={24} /> */}
      {/*  </div> */}
      {/* </div> */}
    </div>
  )
}
