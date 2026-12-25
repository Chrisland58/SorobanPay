//! Property coverage for the authorization boundary on administrator mutations.
//! The fixed role matrix in `security_tests` covers every entry point; this
//! randomized check verifies that a broad range of otherwise-valid updates
//! never persists when the administrator signature is absent.
#[cfg(test)]
mod authorization_property_tests {
    use proptest::prelude::*;
    use soroban_sdk::{testutils::Address as _, Address, Env};

    use crate::{storage::MAX_AMOUNT, SubscriptionProtocol, SubscriptionProtocolClient};

    proptest! {
        #[test]
        fn missing_admin_auth_never_persists_a_valid_limit(raw in any::<u64>()) {
            let env = Env::default();
            env.mock_all_auths();
            let admin = Address::generate(&env);
            let contract_id = env.register(SubscriptionProtocol, ());
            let client = SubscriptionProtocolClient::new(&env, &contract_id);
            client.initialize(&admin);

            let previous = client.get_config().expect("initialized config").max_amount;
            let requested = (raw as i128 % MAX_AMOUNT) + 1;
            env.mock_auths(&[]);
            let result = client.try_set_max_amount(&admin, &requested);
            prop_assert!(result.is_err(), "missing administrator auth must reject update");

            env.mock_all_auths();
            let after = client.get_config().expect("config remains readable").max_amount;
            prop_assert_eq!(after, previous, "rejected update must not persist state");
        }
    }
}
