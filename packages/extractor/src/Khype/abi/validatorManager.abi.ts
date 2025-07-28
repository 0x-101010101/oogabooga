export const validatorManagerAbi = [
  {
    type: 'function',
    name: 'activateValidator',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        internalType: 'address',
      },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'closeRebalanceRequests',
    inputs: [
      {
        name: 'stakingManager',
        type: 'address',
        internalType: 'address',
      },
      {
        name: 'validators',
        type: 'address[]',
        internalType: 'address[]',
      },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'deactivateValidator',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        internalType: 'address',
      },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'getDelegation',
    inputs: [
      {
        name: 'stakingManager',
        type: 'address',
        internalType: 'address',
      },
    ],
    outputs: [
      {
        name: '',
        type: 'address',
        internalType: 'address',
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'hasPendingRebalance',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        internalType: 'address',
      },
    ],
    outputs: [
      {
        name: '',
        type: 'bool',
        internalType: 'bool',
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'rebalanceWithdrawal',
    inputs: [
      {
        name: 'stakingManager',
        type: 'address',
        internalType: 'address',
      },
      {
        name: 'validators',
        type: 'address[]',
        internalType: 'address[]',
      },
      {
        name: 'withdrawalAmounts',
        type: 'uint256[]',
        internalType: 'uint256[]',
      },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'reportRewardEvent',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        internalType: 'address',
      },
      {
        name: 'amount',
        type: 'uint256',
        internalType: 'uint256',
      },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'reportSlashingEvent',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        internalType: 'address',
      },
      {
        name: 'slashAmount',
        type: 'uint256',
        internalType: 'uint256',
      },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'setDelegation',
    inputs: [
      {
        name: 'stakingManager',
        type: 'address',
        internalType: 'address',
      },
      {
        name: 'validator',
        type: 'address',
        internalType: 'address',
      },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'totalRewards',
    inputs: [],
    outputs: [
      {
        name: '',
        type: 'uint256',
        internalType: 'uint256',
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'totalSlashing',
    inputs: [],
    outputs: [
      {
        name: '',
        type: 'uint256',
        internalType: 'uint256',
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'updateValidatorPerformance',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        internalType: 'address',
      },
      {
        name: 'balance',
        type: 'uint256',
        internalType: 'uint256',
      },
      {
        name: 'uptimeScore',
        type: 'uint256',
        internalType: 'uint256',
      },
      {
        name: 'speedScore',
        type: 'uint256',
        internalType: 'uint256',
      },
      {
        name: 'integrityScore',
        type: 'uint256',
        internalType: 'uint256',
      },
      {
        name: 'selfStakeScore',
        type: 'uint256',
        internalType: 'uint256',
      },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'validatorActiveState',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        internalType: 'address',
      },
    ],
    outputs: [
      {
        name: '',
        type: 'bool',
        internalType: 'bool',
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'validatorAt',
    inputs: [
      {
        name: 'index',
        type: 'uint256',
        internalType: 'uint256',
      },
    ],
    outputs: [
      {
        name: '',
        type: 'address',
        internalType: 'address',
      },
      {
        name: '',
        type: 'tuple',
        internalType: 'struct IValidatorManager.Validator',
        components: [
          {
            name: 'balance',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'uptimeScore',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'speedScore',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'integrityScore',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'selfStakeScore',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'lastUpdateTime',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'active',
            type: 'bool',
            internalType: 'bool',
          },
        ],
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'validatorBalance',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        internalType: 'address',
      },
    ],
    outputs: [
      {
        name: '',
        type: 'uint256',
        internalType: 'uint256',
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'validatorCount',
    inputs: [],
    outputs: [
      {
        name: '',
        type: 'uint256',
        internalType: 'uint256',
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'validatorInfo',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        internalType: 'address',
      },
    ],
    outputs: [
      {
        name: '',
        type: 'tuple',
        internalType: 'struct IValidatorManager.Validator',
        components: [
          {
            name: 'balance',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'uptimeScore',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'speedScore',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'integrityScore',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'selfStakeScore',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'lastUpdateTime',
            type: 'uint256',
            internalType: 'uint256',
          },
          {
            name: 'active',
            type: 'bool',
            internalType: 'bool',
          },
        ],
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'validatorLastUpdateTime',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        internalType: 'address',
      },
    ],
    outputs: [
      {
        name: '',
        type: 'uint256',
        internalType: 'uint256',
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'validatorRewards',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        internalType: 'address',
      },
    ],
    outputs: [
      {
        name: '',
        type: 'uint256',
        internalType: 'uint256',
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'validatorScores',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        internalType: 'address',
      },
    ],
    outputs: [
      {
        name: 'uptime',
        type: 'uint256',
        internalType: 'uint256',
      },
      {
        name: 'speed',
        type: 'uint256',
        internalType: 'uint256',
      },
      {
        name: 'integrity',
        type: 'uint256',
        internalType: 'uint256',
      },
      {
        name: 'selfStake',
        type: 'uint256',
        internalType: 'uint256',
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'validatorSlashing',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        internalType: 'address',
      },
    ],
    outputs: [
      {
        name: '',
        type: 'uint256',
        internalType: 'uint256',
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'event',
    name: 'AllRebalanceRequestsClosed',
    inputs: [
      {
        name: 'count',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
      {
        name: 'timestamp',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'DelegationUpdated',
    inputs: [
      {
        name: 'stakingManager',
        type: 'address',
        indexed: true,
        internalType: 'address',
      },
      {
        name: 'oldDelegation',
        type: 'address',
        indexed: true,
        internalType: 'address',
      },
      {
        name: 'newDelegation',
        type: 'address',
        indexed: true,
        internalType: 'address',
      },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'EmergencyCooldownUpdated',
    inputs: [
      {
        name: 'cooldown',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'EmergencyWithdrawalLimitUpdated',
    inputs: [
      {
        name: 'newLimit',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'EmergencyWithdrawalProcessed',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        indexed: true,
        internalType: 'address',
      },
      {
        name: 'amount',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'EmergencyWithdrawalRequested',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        indexed: true,
        internalType: 'address',
      },
      {
        name: 'amount',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'PerformanceReportGenerated',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        indexed: true,
        internalType: 'address',
      },
      {
        name: 'timestamp',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'RebalanceBatchProcessed',
    inputs: [
      {
        name: 'startIndex',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
      {
        name: 'endIndex',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
      {
        name: 'timestamp',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'RebalanceCooldownUpdated',
    inputs: [
      {
        name: 'cooldown',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'RebalanceRequestAdded',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        indexed: true,
        internalType: 'address',
      },
      {
        name: 'amount',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'RebalanceRequestClosed',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        indexed: true,
        internalType: 'address',
      },
      {
        name: 'amount',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'RewardEventReported',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        indexed: true,
        internalType: 'address',
      },
      {
        name: 'amount',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'SlashingEventReported',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        indexed: true,
        internalType: 'address',
      },
      {
        name: 'amount',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'StakeLimitsUpdated',
    inputs: [
      {
        name: 'minLimit',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
      {
        name: 'maxLimit',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'StakeRebalanced',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        indexed: true,
        internalType: 'address',
      },
      {
        name: 'newStake',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'ValidatorActivated',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        indexed: true,
        internalType: 'address',
      },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'ValidatorAdded',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        indexed: true,
        internalType: 'address',
      },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'ValidatorDeactivated',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        indexed: true,
        internalType: 'address',
      },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'ValidatorPerformanceUpdated',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        indexed: true,
        internalType: 'address',
      },
      {
        name: 'timestamp',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
      {
        name: 'blockNumber',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'ValidatorReactivated',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        indexed: true,
        internalType: 'address',
      },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'ValidatorRemoved',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        indexed: true,
        internalType: 'address',
      },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'ValidatorScoreUpdated',
    inputs: [
      {
        name: 'validator',
        type: 'address',
        indexed: true,
        internalType: 'address',
      },
      {
        name: 'totalScore',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
    ],
    anonymous: false,
  },
] as const
