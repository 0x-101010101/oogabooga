'use client'

import HoneyIcon from '@/assets/icons/honey.svg'
import OIcon from '@/assets/icons/m.svg'
import MIcon from '@/assets/icons/o.svg'
import WberraIcon from '@/assets/icons/wbera.svg'
import Image from 'next/image'
import styles from './Router.module.scss'

export function Router() {
  return (
    <div className={styles.root}>
      <div className={styles.route}>
        <div className={styles.dots}>
          {[...Array(35)].map((_, dotIndex) => (
            // eslint-disable-next-line react/no-array-index-key
            <div className={styles.dot} key={dotIndex} />
          ))}
        </div>

        <div className={styles.imageContainer}>
          <Image src={HoneyIcon} alt="honey" width={24} height={24} />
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

      <div className={styles.route}>
        <div className={styles.dots}>
          {[...Array(35)].map((_, dotIndex) => (
            // eslint-disable-next-line react/no-array-index-key
            <div className={styles.dot} key={dotIndex} />
          ))}
        </div>

        <div className={styles.imageContainer}>
          <Image src={HoneyIcon} alt="honey" width={24} height={24} />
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

    </div>
  )
}
